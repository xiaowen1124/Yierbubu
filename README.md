# 一二布布 · Three.js

[打开《花间留影》互动演示](https://xiaowen1124.github.io/Yierbubu/demo-story.html) · [播放 1080p 高清视频](https://xiaowen1124.github.io/Yierbubu/renders/park-story-1080p.mp4) · [播放 720p 视频](https://xiaowen1124.github.io/Yierbubu/renders/park-story-720p.mp4) · [下载完整项目 ZIP](https://github.com/xiaowen1124/Yierbubu/archive/refs/heads/main.zip)

下载项目后，直接用浏览器打开 `demo-story.html` 即可观看《花间留影》。两只熊沿公园小径散步、停下拍照，再继续向前。动画全长 40 秒，支持拖动环视和滚轮缩放。点击 **开启音乐** 可听到随场景循环的原创配乐。720p 和 1080p 下载均含配乐，自定义导出时可取消勾选 **导出时加入配乐**。

| 页面 | 内容 |
| --- | --- |
| `demo-story.html` | 公园连续动画，可调整画幅并导出 MP4 |
| `demo-360.html` | 可自由环视的三维场景 |
| `album.html` | 参考图与对应的三维场景 |
| `index.html` | 基础角色模型 |
| `plush.html` | 短绒材质角色模型 |

[观看 720p 视频样片](renders/park-story-720p.mp4)

### 编辑和构建

场景和角色源码在 `src/`。安装 Node.js 后，在仓库根目录运行以下命令，可重新生成 HTML 演示页。

```sh
npm install
npm run build
```

在《花间留影》右上角打开 **画幅与导出**，选择分辨率和帧率后点击 **导出 MP4**。视频采用 H.264 编码，包含完整动画。浏览器需要支持 WebGL 2 和 WebCodecs 视频编码。
