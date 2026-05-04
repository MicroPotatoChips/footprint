# 足迹

足迹是一款基于 React Native + Expo 的旅行打卡应用。它围绕地图探索、200 米打卡判定、旅行清单、时间线回顾和本地数据备份构建。

## 功能

- 地图页：搜索地点、查看附近推荐、按距离判断“已打卡”或“旅行清单”。
- 时间线：按月份聚合足迹，展示照片、地点、时间、备注和照片数量。
- 详情页：查看大图、地点信息、标签和笔记，支持编辑与删除。
- 我的页：展示打卡、清单和城市统计，支持导出 JSON 备份。

## 环境变量

复制 `.env.example` 为本地 `.env`，并填入自己的高德 Key：

```bash
EXPO_PUBLIC_AMAP_WEB_KEY=your_amap_web_key_here
EXPO_PUBLIC_ENABLE_NATIVE_MAP=false
AMAP_ANDROID_KEY=your_amap_android_key_here
AMAP_IOS_KEY=your_amap_ios_key_here
```

`EXPO_PUBLIC_ENABLE_NATIVE_MAP` 默认建议保持 `false`。如果要启用原生高德地图，请先配置 Native Key 并确认 Android 构建通过。

## 开发

```bash
npm install
npm run android
npm run web
```

Windows PowerShell 如果禁止 `npx.ps1`，可以使用 `npx.cmd`：

```powershell
& 'C:\Program Files\nodejs\npx.cmd' tsc --noEmit
```

## 安全说明

- `.env` 已加入 `.gitignore`，不要提交真实 API Key。
- 曾经暴露在仓库或日志中的高德 Key 应视为泄露，请在高德控制台轮换。
- Android 权限只保留定位、网络和应用实际需要的权限。
- `expo-gaode-map` 的 Kotlin 编译兼容问题通过 `patch-package` 持久化修复。