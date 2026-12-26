# 活动运营控台

[打开网页版](https://changer-create.github.io/liby-festival/sing-v4/)　[下载 Mac 和 Windows 版](https://changer-create.github.io/liby-festival/sing-v4/console/download/)　[使用说明](https://changer-create.github.io/liby-festival/sing-v4/console/guide.html)

本目录发布 0.8.0 编辑预览版。普通访问进入活动控台。原 V4 的专属评委、管理和公屏链接继续连接原场次。请勿将入口文件、带凭据的网址、二维码、名单、照片或活动存档提交到仓库。

- 网页版在本机浏览器内编排和放映，可以管理节目、登记签到、本机评分、揭晓、设置奖池和抽奖。关闭主控台后，关联的本机窗口不再工作。
- 桌面版提供局域网手机签到和评委打分、无边框公屏及扩展屏选择。Mac 版适用于 Apple 芯片，Windows 版为 x64 免安装包。预览版尚未完成功能测试。
- 用「保存活动」导出 JSON 文件，在另一台电脑或另一个版本中点「打开活动」。已连接原 V4 云端时，网页与桌面本地存档均不包含该云端场次的私有数据。

## 目录和构建

主分支的 `source/` 存放桌面客户端、现场业务逻辑、编辑器和网页适配层。`console/` 是编译后的网页，字体样式由两个版本共用，包含对应字体许可。`gh-pages` 分支同时提供桌面版下载所需的二进制资源，下载页面按 `packages.json` 中记录的哈希逐段校验。

构建环境使用 Python 3.9 或更新版本。以下命令从本目录运行，输出到独立目录。
 
```sh
python3 -B source/desktop.py build/app
python3 -B source/pages/build.py build/web
```

桌面端以 Electron 45.8.2 打开 `build/app`，或将整个目录作为对应平台的 `Resources/app`。打包时保留 Electron 的许可证。网页端把 `build/web/console/` 部署在本路径下，保留下载资源和带专属参数的旧版入口。切勿用某一分支直接覆盖其他分支的整棵目录树，门户及各业务发布内容不同。

## 数据与发布

活动和手机服务由运营方控制。GitHub Pages 只分发程序和静态资源。首次进入默认建立本机工作区，不连接旧比赛。原 V4 入口仅按操作者选择加载，口令和比赛数据不属于发布物。公开展示前请保存活动副本，并用现场设备联排。
