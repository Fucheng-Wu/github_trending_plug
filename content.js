chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('收到消息:', message);
  if (message.action === 'parseTrendingPage') {
    const result = parseTrendingPage();
    sendResponse(result);
  }
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM 加载完成');
    setTimeout(() => {
      console.log('页面加载完成，准备解析');
      const result = parseTrendingPage();
      console.log('自动解析结果:', result);
    }, 1000);
  });
} else {
  console.log('页面已加载完成，准备解析');
  setTimeout(() => {
    console.log('延迟解析');
    const result = parseTrendingPage();
    console.log('自动解析结果:', result);
  }, 1000);
}

function parseTrendingPage() {
  try {
    const repositories = [];
    
    const repoElements = document.querySelectorAll('article.Box-row');
    console.log('找到 repo 元素数量:', repoElements.length);
    
    if (repoElements.length > 0) {
      const firstElement = repoElements[0];
      console.log('第一个元素的所有 p 标签:');
      const pElements = firstElement.querySelectorAll('p');
      pElements.forEach((p, index) => {
        console.log(`p[${index}] class="${p.className}" text="${p.textContent.trim()}"`);
      });
    }
    
    repoElements.forEach((element) => {
      const repo = extractRepoInfo(element);
      if (repo) {
        repositories.push(repo);
      }
    });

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
    
    let description = '无描述';
    
    const pElements = element.querySelectorAll('p');
    for (const p of pElements) {
      const classList = p.className || '';
      if (classList.includes('col-9') && classList.includes('color-fg-muted')) {
        description = p.textContent.trim();
        console.log('通过 col-9 color-fg-muted 找到描述:', description);
        break;
      }
    }
    
    if (!description || description === '' || description === '无描述') {
      for (const p of pElements) {
        const classList = p.className || '';
        if (classList.includes('col-9')) {
          description = p.textContent.trim();
          console.log('通过 col-9 class 找到描述:', description);
          break;
        }
      }
    }
    
    if (!description || description === '' || description === '无描述') {
      for (const p of pElements) {
        const classList = p.className || '';
        if (classList.includes('color-fg-muted')) {
          description = p.textContent.trim();
          console.log('通过 color-fg-muted class 找到描述:', description);
          break;
        }
      }
    }
    
    if (!description || description === '' || description === '无描述') {
      for (const p of pElements) {
        const text = p.textContent.trim();
        if (text && text.length > 10 && !text.includes('stars') && !text.includes('forks') && !text.includes('today')) {
          description = text;
          console.log('通过遍历 p 标签找到描述:', description);
          break;
        }
      }
    }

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

    console.log('项目信息:', { name, owner, description, stars, todayStars, forks });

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
