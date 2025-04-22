# 玄幻世界 (Fantasy World 3D)

[English](README.md) | [中文](README_zh.md)

一个使用 Three.js 和 Vite 构建的 3D 玄幻世界，具有神秘的环境、浮岛、魔法粒子和交互式元素。

## 功能特点

- 沉浸式 3D 环境，拥有浮动岛屿
- 动态水面和天空模拟
- 魔法粒子效果
- 神秘的建筑和装饰
- 响应式设计，适用于各种设备
- 流畅的相机控制，便于探索世界

## 使用技术

- [Three.js](https://threejs.org/) - 3D JavaScript 库
- [Vite](https://vitejs.dev/) - 下一代前端构建工具
- 现代 JavaScript (ES6+)
- CSS3 用于样式和动画

## 开始使用

### 前提条件

- Node.js (版本 14.18+ 或 16+)
- npm 或 yarn

### 安装

1. 克隆仓库
   ```bash
   git clone https://github.com/zym9863/fantasy-world-3d.git
   cd fantasy-world-3d
   ```

2. 安装依赖
   ```bash
   npm install
   # 或
   yarn
   ```

3. 启动开发服务器
   ```bash
   npm run dev
   # 或
   yarn dev
   ```

4. 打开浏览器并导航到 `http://localhost:5173`

## 生产环境构建

要为生产环境构建项目，运行：

```bash
npm run build
# 或
yarn build
```

要在本地预览生产构建：

```bash
npm run preview
# 或
yarn preview
```

## 项目结构

```
fantasy-world-3d/
├── public/            # 静态资源
│   ├── icons/         # SVG 图标
│   └── particles.js   # 粒子系统
├── src/               # 源文件
│   └── main.js        # 主应用代码
├── index.html         # 入口 HTML 文件
├── package.json       # 项目依赖和脚本
└── README.md          # 项目文档
```

## 许可证

本项目采用 MIT 许可证 - 详情请参阅 LICENSE 文件。

## 致谢

- Three.js 社区提供的优秀文档和示例
- Vite 团队提供的快速开发体验
