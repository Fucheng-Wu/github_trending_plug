const loadingElement = document.getElementById('loading');
const emptyElement = document.getElementById('empty');
const errorElement = document.getElementById('error');
const repoListElement = document.getElementById('repoList');
const refreshBtn = document.getElementById('refreshBtn');
const retryBtn = document.getElementById('retryBtn');
const retryErrorBtn = document.getElementById('retryErrorBtn');
const errorMessageElement = document.getElementById('errorMessage');

document.addEventListener('DOMContentLoaded', () => {
  console.log('Popup 页面已加载');
  loadTrendingData();
});

refreshBtn.addEventListener('click', () => {
  loadTrendingData(true);
});

retryBtn.addEventListener('click', () => {
  loadTrendingData(true);
});

retryErrorBtn.addEventListener('click', () => {
  loadTrendingData(true);
});

async function loadTrendingData(forceRefresh = false) {
  showLoading();
  console.log('开始加载数据, forceRefresh:', forceRefresh);

  try {
    if (forceRefresh) {
      console.log('强制刷新数据');
      const response = await chrome.runtime.sendMessage({ action: 'fetchTrendingData' });
      console.log('fetchTrendingData 响应:', response);
      
      if (response.success) {
        console.log('数据获取成功，开始渲染');
        renderRepoList(response.data);
        hideLoading();
      } else {
        console.error('数据获取失败:', response.error);
        showError(response.error || '获取数据失败');
      }
    } else {
      console.log('尝试获取缓存数据');
      const cachedResponse = await chrome.runtime.sendMessage({ action: 'getCachedData' });
      console.log('getCachedData 响应:', cachedResponse);
      
      if (cachedResponse) {
        console.log('使用缓存数据，开始渲染');
        renderRepoList(cachedResponse);
        hideLoading();
      } else {
        console.log('无缓存数据，获取新数据');
        const response = await chrome.runtime.sendMessage({ action: 'fetchTrendingData' });
        console.log('fetchTrendingData 响应:', response);
        
        if (response.success) {
          console.log('数据获取成功，开始渲染');
          renderRepoList(response.data);
          hideLoading();
        } else {
          console.error('数据获取失败:', response.error);
          showError(response.error || '获取数据失败');
        }
      }
    }
  } catch (error) {
    console.error('加载数据失败:', error);
    showError(error.message || '加载失败，请重试');
  }
}

function showLoading() {
  loadingElement.style.display = 'flex';
  emptyElement.style.display = 'none';
  errorElement.style.display = 'none';
  repoListElement.innerHTML = '';
}

function hideLoading() {
  loadingElement.style.display = 'none';
}

function showEmpty() {
  loadingElement.style.display = 'none';
  emptyElement.style.display = 'flex';
  errorElement.style.display = 'none';
  repoListElement.innerHTML = '';
}

function showError(message) {
  loadingElement.style.display = 'none';
  emptyElement.style.display = 'none';
  errorElement.style.display = 'flex';
  repoListElement.innerHTML = '';
  errorMessageElement.textContent = message;
}

function renderRepoList(repositories) {
  console.log('renderRepoList 开始, repositories:', repositories);
  if (!repositories || repositories.length === 0) {
    showEmpty();
    return;
  }

  hideLoading();
  repoListElement.innerHTML = '';

  repositories.forEach((repo, index) => {
    console.log(`渲染项目 ${index}:`, repo);
    const repoItem = createRepoItem(repo, index);
    repoListElement.appendChild(repoItem);
  });

  console.log(`成功渲染 ${repositories.length} 个项目`);
}

function createRepoItem(repo, index) {
  const item = document.createElement('div');
  item.className = 'repo-item';
  item.style.animationDelay = `${index * 0.05}s`;
  
  item.innerHTML = `
    <div class="repo-header">
      <span class="repo-owner">${escapeHtml(repo.owner)}</span>
      <span class="repo-separator">/</span>
      <a href="${escapeHtml(repo.url)}" class="repo-name" target="_blank" data-url="${escapeHtml(repo.url)}">${escapeHtml(repo.name)}</a>
    </div>
    <p class="repo-description">${escapeHtml(repo.description)}</p>
    <div class="repo-stats">
      <div class="stat stars" title="总 Stars 数">
        <svg viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 .25a.75.75 0 01.673.418l1.882 3.815 4.21.612a.75.75 0 01.416 1.279l-3.046 2.97.719 4.192a.75.75 0 01-1.088.791L8 12.347l-3.766 1.98a.75.75 0 01-1.088-.79l.72-4.194L.818 6.374a.75.75 0 01.416-1.28l4.21-.611L7.327.668A.75.75 0 018 .25z"/>
        </svg>
        <span>${escapeHtml(repo.stars)}</span>
      </div>
      <div class="stat today-stars" title="今日 Stars 数">
        <span class="badge today">+${escapeHtml(repo.todayStars)}</span>
      </div>
      <div class="stat forks" title="Forks 数">
        <svg viewBox="0 0 16 16" fill="currentColor">
          <path d="M5 3.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm0 2.122a2.25 2.25 0 10-1.5 0v.878A2.25 2.25 0 005.75 8.5h1.5v2.128a2.251 2.251 0 101.5 0V8.5h1.5a2.25 2.25 0 002.25-2.25v-.878a2.25 2.25 0 10-1.5 0v.878a.75.75 0 01-.75.75h-4.5A.75.75 0 015 6.25v-.878zm3.75 7.378a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm3-8.75a.75.75 0 100-1.5.75.75 0 000 1.5z"/>
        </svg>
        <span>${escapeHtml(repo.forks)}</span>
      </div>
    </div>
  `;

  item.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') {
      e.preventDefault();
    }
    openRepoUrl(repo.url);
  });

  return item;
}

function openRepoUrl(url) {
  chrome.tabs.create({ url: url });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
