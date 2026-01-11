chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('收到消息:', message);
  if (message.action === 'parseTrendingPage') {
    parseTrendingPage().then(sendResponse);
    return true;
  }
});

async function translateText(text) {
  if (!text || text === '无描述') return text;
  
  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|zh-CN`);
    const data = await response.json();
    
    if (data.responseStatus === 200 && data.responseData) {
      return data.responseData.translatedText;
    }
    return text;
  } catch (error) {
    console.error('翻译失败:', error);
    return text;
  }
}

async function parseTrendingPage() {
  try {
    const repositories = [];
    
    const repoElements = document.querySelectorAll('article.Box-row');
    
    for (const element of repoElements) {
      const repo = extractRepoInfo(element);
      if (repo) {
        repo.description = await translateText(repo.description);
        repositories.push(repo);
      }
    }

    if (repositories.length === 0) {
      return { success: false, error: '未找到任何项目' };
    }

    console.log(`成功解析 ${repositories.length} 个项目`);
    return { success: true, data: repositories };
  } catch (error) {
    console.error('解析页面失败:', error);
    return { success: false, error: error.message };
  }
}

function extractRepoInfo(element) {
  try {
    const titleElement = element.querySelector('h2 a');
    if (!titleElement) return null;

    const titleText = titleElement.textContent.trim();
    const url = titleElement.href;
    
    const descriptionElement = element.querySelector('p.col-9.color-fg-muted.my-1.pr-4');
    const description = descriptionElement ? descriptionElement.textContent.trim() : '无描述';

    const starsElement = element.querySelector('a[href*="/stargazers"]');
    const stars = starsElement ? starsElement.textContent.trim() : '0';

    const forksElement = element.querySelector('a[href*="/forks"]');
    const forks = forksElement ? forksElement.textContent.trim() : '0';

    const todayStarsElement = element.querySelector('span.d-inline-block.float-sm-right');
    let todayStars = '0';
    if (todayStarsElement) {
      const match = todayStarsElement.textContent.match(/(\d+)\s*stars\s*today/i);
      if (match) {
        todayStars = match[1];
      }
    }

    const [owner, name] = titleText.split('/').map(s => s.trim());

    return {
      name: name,
      owner: owner,
      fullName: titleText,
      description: description,
      stars: stars,
      todayStars: todayStars,
      forks: forks,
      url: url
    };
  } catch (error) {
    console.error('提取项目信息失败:', error);
    return null;
  }
}

console.log('GitHub Trending Content Script 已加载');

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM 加载完成');
    setTimeout(async () => {
      console.log('页面加载完成，准备解析');
      const result = await parseTrendingPage();
      console.log('自动解析结果:', result);
    }, 1000);
  });
} else {
  console.log('页面已加载完成，准备解析');
  setTimeout(async () => {
    console.log('延迟解析');
    const result = await parseTrendingPage();
    console.log('自动解析结果:', result);
  }, 1000);
}
