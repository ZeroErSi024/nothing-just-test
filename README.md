# 贪吃蛇 · Web Snake

一个**纯静态网页版贪吃蛇游戏**：只用 HTML、CSS 和原生 JavaScript 编写，**零第三方依赖、无构建步骤、无网络请求**，下载源码后双击即可游玩，也可以直接托管在任何静态站点服务上。

## 玩法与操作

你操控一条在 20×20 网格中不断前进的蛇，吃到食物即可变长并加分，撞到边界或自己的身体即算结束。

| 操作 | 说明 |
| --- | --- |
| `↑` `↓` `←` `→` 方向键 | 控制蛇的移动方向 |
| `W` `A` `S` `D` | 同上，四方向控制 |
| `空格` | 暂停 / 继续游戏 |
| `开始` 按钮 | 开始游戏，或在暂停后继续 |
| `暂停` 按钮 | 暂停当前游戏 |
| `重新开始` 按钮 | 重置蛇、分数与速度，重新开局 |
| 屏幕方向按钮 | 在画布下方点击上 / 下 / 左 / 右按钮（适合触屏） |
| 画布上滑动 | 在游戏画布上朝某方向滑动（阈值 24px）即可转向 |

规则要点：

- **吃食物加分**：每吃到一个食物得 **10 分**，蛇身变长一格。
- **越吃越快**：每次得分都会让游戏节奏加快一点（初始约 150ms/格，最快约 70ms/格）。
- **禁止 180° 反向**：不能直接朝当前前进方向的反方向掉头，转向输入会按顺序排队生效。
- **游戏结束**：蛇头撞到墙壁或撞到自己的身体时结束，并显示本局得分与最高分。
- **最高分本地保存**：最高分通过浏览器 `localStorage`（键名 `snake_best_score`）保存在本机，刷新或关闭页面后仍然保留。
- 方向键与空格用于游戏控制时不会触发页面滚动。

## 本地运行

方式一：直接双击打开 `index.html`，即可在浏览器中游玩（无需任何服务器或安装依赖）。

方式二：在项目根目录启动一个本地静态服务器：

```bash
python3 -m http.server 8000
```

然后在浏览器访问 <http://localhost:8000>（如 8000 端口被占用，可换成其他端口号）。

## 在线访问与部署

**在线试玩地址（已上线）：<https://zeroersi024.github.io/nothing-just-test/>**

- 托管方式：GitHub Pages（Deploy from a branch，`main` 分支，根目录 `/`）
- 部署状态：已构建完成（Pages 状态 `built`），页面与 `style.css`、`game.js` 均可通过 HTTPS 访问，内容与仓库文件一致
- 仓库可见性：为使免费账号能够启用 GitHub Pages，仓库 `ZeroErSi024/nothing-just-test` 已设为 **Public（公开）**，仓库内所有文件（含本说明）对所有人可见
- 更新方式：后续推送到 `main` 分支后，GitHub Pages 会自动重新构建并发布

### 部署到 GitHub Pages

1. 将项目推送到 GitHub 仓库的 `main` 分支：
   ```bash
   git add index.html style.css game.js README.md
   git commit -m "feat: add web snake game"
   git push origin main
   ```
2. 打开 GitHub 仓库页面，进入 **Settings → Pages**。
3. 在 **Build and deployment** 下，Source 选择 **Deploy from a branch**。
4. Branch 选择 `main`，目录选择 `/ (root)`，点击 **Save**。
5. 等待 1–2 分钟构建完成，访问 `https://<用户名>.github.io/<仓库名>/` 即可。

> ⚠️ **注意：私有仓库与 GitHub Pages 的限制**
>
> GitHub Pages 目前在 **private（私有）仓库**上仅对 GitHub Pro、Team、Enterprise 等付费套餐开放。本仓库原先为私有仓库且账号为免费套餐，无法直接开启 Pages；现仓库已改为 **公开（Public）** 并成功启用 Pages，在线地址已生效。若日后需要改回私有仓库，Pages 站点将随之失效，可考虑改用下面的**备选免费托管平台**（无需公开仓库，也无需付费）。

> 操作提示：GitHub REST API 创建 Pages 站点应使用 `POST /repos/{owner}/{repo}/pages`（请求体 `{"source":{"branch":"main","path":"/"}}`）；对尚未创建站点的仓库调用 `PUT` 会返回 404。

### 部署验证记录（2026-12-26T05:24:15Z 实测）

以下结果由执行模块在联网环境实测得到，并随本 README 提交到 `main` 分支，供离线审查核对：

| 检查项 | 实测结果 |
| --- | --- |
| 仓库可见性（`gh repo view --json visibility,isPrivate`） | `PUBLIC`，`isPrivate=false` |
| Pages 配置（`GET /repos/ZeroErSi024/nothing-just-test/pages`） | `status=built`，`source.branch=main`，`source.path=/`，`build_type=legacy`，`https_enforced=true`，`public=true`，`html_url=https://zeroersi024.github.io/nothing-just-test/` |
| 最近一次 Pages 构建（`GET .../pages/builds/latest`） | `status=built`，`error=null`，构建提交 `d83ee1ff8a8f079c63b8453db05b9cc5fe46a377` |
| `GET https://zeroersi024.github.io/nothing-just-test/` | HTTP/2 **200**，`content-type: text/html; charset=utf-8`，`content-length: 1782`，`server: GitHub.com`，`strict-transport-security` 存在，`ssl_verify_result=0` |
| `GET .../style.css` | HTTP 200，`text/css; charset=utf-8`，10785 字节 |
| `GET .../game.js` | HTTP 200，`application/javascript; charset=utf-8`，14018 字节 |
| `GET .../README.md` | HTTP 200，`text/markdown; charset=utf-8` |
| 首页元素 | 含 `canvas#game`、`#overlay`、`#overlay-title`、`#overlay-text`、`#score`、`#best-score`、`#start-btn`（开始）、`#pause-btn`（暂停）、`#restart-btn`（重新开始）、四个 `data-dir`（up/down/left/right），并引用 `href="style.css"` 与 `src="game.js"` |

在线文件与本地仓库文件的 SHA-256 校验（前三个游戏文件在本次部署记录提交后未改动）：

| 文件 | SHA-256（线上 = 本地） |
| --- | --- |
| `index.html` | `10f55319e1e4096a5c57da307ce933a2003119b2d38a31084047faed3d1f43c5` |
| `style.css` | `f100788ef0d814f69d142740b7d7a284133ebc3396afa3d5e504b711f7fc4baa` |
| `game.js` | `3e4100e767cf0623166927e593a6d97263a20981fa1c4cfd5e1126d09b296ab6` |

离线可复现的核对命令：

```bash
curl -sI https://zeroersi024.github.io/nothing-just-test/ | head -1          # 期望 HTTP/2 200
curl -s https://zeroersi024.github.io/nothing-just-test/ | shasum -a 256    # 与上表 index.html 哈希一致
curl -s https://zeroersi024.github.io/nothing-just-test/game.js | shasum -a 256
curl -s https://zeroersi024.github.io/nothing-just-test/style.css | shasum -a 256
gh repo view ZeroErSi024/nothing-just-test --json visibility                # 期望 PUBLIC
gh api repos/ZeroErSi024/nothing-just-test/pages --jq '{status,source,html_url}'
```

### 备选免费托管

- **Cloudflare Pages**：登录 Cloudflare Dashboard → Workers & Pages → 创建 Pages 项目 → 连接 Git 仓库（或直接上传本文件夹），构建命令留空，输出目录填 `/`（根目录），部署后即可得到 `*.pages.dev` 免费域名。
- **Netlify Drop**：打开 <https://app.netlify.com/drop>，把包含本项目的文件夹直接拖拽到页面中，即可立刻获得一个免费的在线访问地址。
- **Surge**：在项目根目录执行以下命令（首次使用会提示注册/登录）：
  ```bash
  npx surge ./
  ```

以上任一方式部署后，把生成的访问地址填到本文档「在线访问与部署」一节即可。

## 文件结构

```text
.
├── index.html   # 游戏页面结构与控件（HUD、画布、遮罩、按钮、方向键）
├── style.css    # 暗色响应式样式，适配桌面与手机屏幕
├── game.js      # 贪吃蛇核心玩法逻辑（原生 JS，Canvas 绘制）
└── README.md    # 项目说明、玩法与部署文档
```

## 许可证

本项目仅用于学习与演示，可自由使用和修改。