chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'parseTrendingPage') {
    parseTrendingPage().then(sendResponse);
    return true;
  }
});

const TRANSLATION_CACHE_KEY = 'github_trending_translation_cache';
const CACHE_DURATION = 7 * 24 * 60 * 60 * 1000;

async function getCachedTranslation(text) {
  try {
    const result = await chrome.storage.local.get(TRANSLATION_CACHE_KEY);
    if (result[TRANSLATION_CACHE_KEY] && result[TRANSLATION_CACHE_KEY][text]) {
      const { translatedText, timestamp } = result[TRANSLATION_CACHE_KEY][text];
      const now = Date.now();
      if (now - timestamp < CACHE_DURATION) {
        return translatedText;
      }
    }
    return null;
  } catch (error) {
    console.error('获取翻译缓存失败:', error);
    return null;
  }
}

async function cacheTranslation(text, translatedText) {
  try {
    const result = await chrome.storage.local.get(TRANSLATION_CACHE_KEY);
    const cache = result[TRANSLATION_CACHE_KEY] || {};
    cache[text] = {
      translatedText: translatedText,
      timestamp: Date.now()
    };
    await chrome.storage.local.set({ [TRANSLATION_CACHE_KEY]: cache });
  } catch (error) {
    console.error('保存翻译缓存失败:', error);
  }
}

async function translateWithGoogleTranslate(text) {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url);
    const data = await response.json();
    
    if (data && data[0]) {
      return data[0].map(item => item[0]).join('');
    }
    return null;
  } catch (error) {
    console.error('Google Translate 翻译失败:', error);
    return null;
  }
}

async function translateWithMyMemory(text) {
  try {
    const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|zh-CN`);
    const data = await response.json();
    
    if (data.responseStatus === 200 && data.responseData) {
      return data.responseData.translatedText;
    }
    return null;
  } catch (error) {
    console.error('MyMemory 翻译失败:', error);
    return null;
  }
}

async function translateWithLibreTranslate(text) {
  try {
    const response = await fetch('https://libretranslate.com/translate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: text,
        source: 'en',
        target: 'zh',
        format: 'text'
      })
    });
    const data = await response.json();
    
    if (data.translatedText) {
      return data.translatedText;
    }
    return null;
  } catch (error) {
    console.error('LibreTranslate 翻译失败:', error);
    return null;
  }
}

async function translateToChinese(text) {
  if (!text || text === '无描述' || text.length < 2) return text;
  
  const cached = await getCachedTranslation(text);
  if (cached) {
    return cached;
  }
  
  const translators = [
    translateWithGoogleTranslate,
    translateWithMyMemory,
    translateWithLibreTranslate
  ];
  
  for (const translator of translators) {
    try {
      const translated = await translator(text);
      if (translated && translated !== text) {
        await cacheTranslation(text, translated);
        return translated;
      }
    } catch (error) {
      console.error('翻译器执行失败:', error);
      continue;
    }
  }
  
  return text;
}

async function parseTrendingPage() {
  try {
    const repositories = [];
    
    const repoElements = document.querySelectorAll('article.Box-row');
    
    for (const element of repoElements) {
      const repo = extractRepoInfo(element);
      if (repo) {
        repo.description = await translateToChinese(repo.description);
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
