# GitHub Trending 浏览器插件

## 项目简介

这是一个基于 Manifest V3 的 Microsoft Edge 浏览器插件，用于获取和展示 GitHub Trending 页面中的热门项目信息。

## 功能说明

### 主要功能
- **自动爬取 GitHub Trending**：访问 `https://github.com/trending` 页面并解析项目列表
- **展示项目信息**：以列表形式展示以下信息：
  - 项目名称
  - 项目描述
  - Stars 数量
  - 今日 Stars 数量
  - Forks 数量
  - 项目 URL
- **快速跳转**：点击项目列表项可直接跳转到对应的 GitHub 项目页面

### 使用方法
1. 点击浏览器工具栏中的插件图标
2. 插件会自动获取 GitHub Trending 的热门项目列表
3. 在弹出窗口中浏览项目信息
4. 点击任意项目可跳转到对应的 GitHub 仓库页面

## 技术架构

### 文件结构
```
github_trending_plug/
├── manifest.json          # Manifest V3 配置文件
├── background.js          # Service Worker（后台服务）
├── content.js             # Content Script（内容脚本）
├── popup.html             # 弹出窗口页面
├── popup.css              # 弹出窗口样式
├── popup.js               # 弹出窗口交互逻辑
├── icons/                 # 插件图标
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # 项目说明文档
```

### 核心组件

#### 1. manifest.json
- 插件配置文件
- 定义权限、图标、脚本等
- 使用 Manifest V3 规范

#### 2. background.js (Service Worker)
- 监听插件图标点击事件
- 处理消息通信
- 管理数据缓存

#### 3. content.js (Content Script)
- 注入到 GitHub Trending 页面
- 解析页面 DOM 结构
- 提取项目详细信息

#### 4. popup.html / popup.css / popup.js
- 弹出窗口界面
- 展示项目列表
- 处理用户交互

## 数据结构

### 项目信息对象
```javascript
{
  name: "项目名称",
  description: "项目描述",
  stars: "总 Stars 数",
  todayStars: "今日 Stars 数",
  forks: "Forks 数",
  url: "项目 URL"
}
```

## 权限说明

插件需要以下权限：
- `activeTab`：访问当前标签页
- `scripting`：注入内容脚本
- `storage`：存储缓存数据
- `https://github.com/trending/*`：访问 GitHub Trending 页面

## 设计风格

采用大厂设计风格：
- 简洁明了的界面布局
- 现代化配色方案
- 响应式设计
- 流畅的交互动画

## 开发环境

- 浏览器：Microsoft Edge（基于 Chromium）
- 插件规范：Manifest V3
- 开发语言：HTML, CSS, JavaScript

## 安装方法

1. 下载插件源代码
2. 打开 Edge 浏览器，访问 `edge://extensions/`
3. 开启"开发人员模式"
4. 点击"加载已解压的扩展程序"
5. 选择插件根目录

## 注意事项

- 插件仅在访问 GitHub Trending 页面时获取数据
- 数据会缓存一段时间，避免频繁请求
- 遵循 GitHub 的使用条款和爬虫规则

## 未来优化方向

- 支持按语言筛选项目
- 支持按时间范围筛选（今日、本周、本月）
- 添加收藏功能
- 支持自定义刷新频率
- 添加深色模式
