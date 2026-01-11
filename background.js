const GITHUB_TRENDING_URL = 'https://github.com/trending';
const CACHE_KEY = 'github_trending_data';
const CACHE_DURATION = 30 * 60 * 1000;

chrome.runtime.onInstalled.addListener(() => {
  console.log('GitHub Trending 插件已安装');
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background 收到消息:', message);
  if (message.action === 'fetchTrendingData') {
    fetchTrendingData().then(sendResponse);
    return true;
  }
  
  if (message.action === 'getCachedData') {
    getCachedData().then(sendResponse);
    return true;
  }
  
  if (message.action === 'saveData') {
    saveData(message.data).then(() => sendResponse({ success: true }));
    return true;
  }
});

async function fetchTrendingData() {
  try {
    // const cachedData = await getCachedData();
    // if (cachedData) {
    //   console.log('使用缓存数据');
    //   return { success: true, data: cachedData, fromCache: true };
    // }

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tab.url && tab.url.includes('github.com/trending')) {
      console.log('当前页面是 GitHub Trending，直接解析');
      const result = await chrome.tabs.sendMessage(tab.id, { action: 'parseTrendingPage' });
      if (result && result.success) {
        await saveData(result.data);
        return { success: true, data: result.data, fromCache: false };
      }
    }

    const newTab = await chrome.tabs.create({ url: GITHUB_TRENDING_URL, active: false });
    
    await new Promise((resolve) => {
      const listener = (tabId, changeInfo) => {
        if (tabId === newTab.id && changeInfo.status === 'complete') {
          chrome.tabs.onUpdated.removeListener(listener);
          resolve();
        }
      };
      chrome.tabs.onUpdated.addListener(listener);
    });

    await new Promise(resolve => setTimeout(resolve, 3000));

    const result = await chrome.tabs.sendMessage(newTab.id, { action: 'parseTrendingPage' });
    
    if (result && result.success) {
      await saveData(result.data);
      await chrome.tabs.remove(newTab.id);
      return { success: true, data: result.data, fromCache: false };
    }

    await chrome.tabs.remove(newTab.id);
    return { success: false, error: '无法解析页面数据' };
  } catch (error) {
    console.error('获取 Trending 数据失败:', error);
    return { success: false, error: error.message };
  }
}

async function getCachedData() {
  try {
    const result = await chrome.storage.local.get(CACHE_KEY);
    if (result[CACHE_KEY]) {
      const { data, timestamp } = result[CACHE_KEY];
      const now = Date.now();
      if (now - timestamp < CACHE_DURATION) {
        return data;
      }
    }
    return null;
  } catch (error) {
    console.error('获取缓存数据失败:', error);
    return null;
  }
}

async function saveData(data) {
  try {
    await chrome.storage.local.set({
      [CACHE_KEY]: {
        data: data,
        timestamp: Date.now()
      }
    });
    console.log('数据已保存到缓存');
  } catch (error) {
    console.error('保存数据失败:', error);
  }
}
