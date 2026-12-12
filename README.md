# itakeo.com/wx「集赞」仿微信 React SPA —— 1:1 镜像

> **非官方镜像，仅供个人学习与体验。** 本仓库内的页面代码、样式、图片、表情、文案等均来自 https://itakeo.com/wx/ ，版权归原作者所有；
> 请勿用于商业用途或二次分发。如有侵权，请提 Issue 联系删除。

本目录是 **https://itakeo.com/wx/**（站内版本号 `v3.19.10`，2026-12-08 在线部署）的完整镜像：
原作者的 JS / CSS / HTML / 图片 / 表情等 **128 个文件原样复制**，仅做两类最小改动——
① 把资源 URL 指向本地；② 把原作者埋在代码里的 **域名锁 / 设备门控** 改为与"在 itakeo.com 上运行"等价的常量。
逻辑、样式、交互、文案与原站一致（首页 DOM 与截图逐字节一致，详见文末「验证」）。

另附带 3 个原站没有的辅助文件（见「与原站的全部差异」第 5、6 节）：`desktop.js` / `desktop.html` 让桌面浏览器也能像真机一样点得进去，
`seed.js` 给朋友圈预置一批好友动态。它们**不修改原站任何 JS/CSS**，在手机上 `desktop.js` 不生效。

## 在线访问（GitHub Pages）

**https://wang-neo.github.io/itakeo-wx/** —— 电脑浏览器直接打开即可（自动进入手机壳，鼠标可点），手机也可访问。

GitHub Pages 只能托管静态文件，`server.js` 的 5 个后端 API 代理在线上无法运行，因此以下**联网功能在线上版本不可用**：
时间校正（点"校正"会提示"校正失败"）、激活码校验 / 激活 / 云端数据、发布朋友圈时的"获取链接标题"、打开公众号文章链接。
聊天、朋友圈（含预置的 20 条动态、点赞、评论、删除）、通讯录、资料页等**本地功能完整可用**。
需要完整功能请克隆本仓库后用 `node server.js` 在本地运行。

## 运行（本地，完整功能）

```
node server.js            # 默认 http://localhost:8080/
node server.js 3000       # 指定端口
```

Windows 下也可以直接双击 `start.bat`（可选参数为端口），它会启动服务并在浏览器打开 http://localhost:8080/。

- 零依赖，Node.js ≥ 16。
- **电脑上直接打开即可**：宽屏 + 鼠标环境下自动进入 `desktop.html` 手机壳（居中的 390×844"手机"，窗口不够高时整体缩放），
  页面里的鼠标点击 / 拖动会被转成触摸事件，朋友圈、聊天、通讯录、资料页、发现页都能点进去。
  想看原站在桌面上的原始渲染（1:1、但鼠标点不进去），在地址后加 `?noframe=1`。
- **手机上**与原站行为完全一致（桌面兼容层在纯触屏设备上不生效）。
- 手机端 H5，建议视口 390×844；若用 Chrome DevTools 设备模拟，UA 需为 iPhone Safari 且含 `Version/NN`
  （原站 index.html 的内联脚本与 JS 都会检测 UA；用桌面 UA 打开时原站会按"非 iPhone"渲染并可能与手机上观感不同）。
  可用 UA：`Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1`
- 请通过 `server.js` 访问（不要直接双击 `index.html`）：页面注册了 Service Worker、使用相对路径资源，且部分功能需要下文的后端代理。
- **首次打开会自动刷新一次**（`seed.js` 写入朋友圈预置内容后让原站重新读取），之后不再发生，属正常现象。
- 之前访问过旧版镜像、仍看到旧界面时：页面是 cache-first 的 Service Worker 缓存，**刷新一次**（或 Ctrl+F5）即可换新。
- 需要联网：激活码校验、链接标题/正文抓取、云端数据读写等仍由 itakeo.com 的后端提供（见「后端 API 代理」）。

## 目录

```
index.html                       原站 index.html（改 2 处 JS/CSS 地址 + 注入 seed.js、desktop.js 两个 <script>）
static/main.b5ce07d1.js          原站 JS 包（2.39 MB，含 A–P 共 16 处锁补丁 + 9 处 URL 本地化）
static/main.43c4b117.css         原站 CSS（仅改 6 处雪碧图地址）
static/iconSprites.*.png         雪碧图（原样）
static/media/*                   9 个图片（原样）
emoji/1.png … emoji/110.png      110 个表情（原样）
qq_ava.js / upDate.html          页面内嵌的作者脚本 / 更新说明页（原样）
sw.js / manifest.json / logo.png PWA 相关（sw.js 有补丁 Q + 缓存名升级）
server.js                        零依赖静态服务器 + 5 个后端 API 透明代理（本镜像新增）
start.bat                        Windows 一键启动（本镜像新增）
desktop.js / desktop.html        桌面浏览器兼容层 + 手机壳（本镜像新增，补丁 R）
seed.js                          朋友圈预置内容（本镜像新增，补丁 T）
.nojekyll / .gitattributes       Pages 跳过 Jekyll；git 不转换换行符（保证文件逐字节不变）
README.md                        本文件
```

## 与原站的全部差异

### 1. 资源 URL 本地化（不改动任何逻辑）

| 文件 | 原值 | 改为 | 处数 |
|---|---|---|---|
| index.html | `//list.itakeo.com/static/main.b5ce07d1.js` / `main.43c4b117.css` | `./static/...` | 2 |
| main.css | `//list.itakeo.com/static/iconSprites.1cff6f3c7f0977396bdb.png` | `./iconSprites...png` | 6 |
| main.js | `https://itakeo.com/wx/emoji/`、`…/static/media/wxid.png?t=`、`…/qq_ava.js`、`…/upDate.html` | `./emoji/` 等相对路径 | 4 |
| main.js | 5 个后端 API：`https://itakeo.com/wx/{check,gets,find,getWxTitle,getLinkHtml}/?…` | `./check/?…` 等（由 server.js 代理） | 5 |

### 2. 域名锁 / 设备门控补丁（main.js，共 16 处）

原作者在混淆代码中埋了多处以 `location.host` / `origin` / `document.domain` 为条件的门控，
在非 itakeo.com 域名下会造成：跳转 `about:blank`、死循环、页面切换/底部 tab 失效、弹窗无法关闭或没有按钮、
聊天列表被清空、激活码校验直接失败等。原站在 itakeo.com 上这些条件**全部为真/假**，
因此每处都替换为等价常量，其余代码一字不动：

| # | 位置 | 原逻辑（在 itakeo.com 上） | 补丁 |
|---|---|---|---|
| A | 包尾 `domainLock`（javascript-obfuscator 自带） | `document.domain` 不在 `[".itakeo.com","itakeo.com"]` → 跳转 `about:blank` | 条件恒假 |
| B | 页面导航点击处理（generator） | `location.host.indexOf("ita")<0` 则直接 `return`（页面切换失效） | 条件恒假 |
| C | 矩阵/触摸库（模块 98941） | `location.host.indexOf("ke")<0` → `for(;;)` 死循环 | 条件恒假 |
| D | 弹窗组件 `c_alert_dialog` 关闭 | `location.host.match(/keo/gi)` 才执行关闭动画/移除 | 正则改为 `/.*/gi` |
| E/F | 主组件（2 处） | `host.match(/keo/gi) \|\| setXxx(false)`、`host.match(/keo/gi) && <右侧按钮/>` | 正则改为 `/.*/gi` |
| G | 页面切换动画 | `location.href.indexOf("keo")<0` → 删除 `.inpBox2[1]` 内的 div | 条件恒假 |
| H | `store.upDateMomentArr` | 2 s 后 `location.href.indexOf('ck')>0` → `for(;;)` 死循环 | 去掉死循环 |
| I | 导航处理 | `btoa(location.host)` 必须匹配 `/(eo\.co\|eo\.gi)/` 才清红点/更新 hash | 正则改为 `/.*/g` |
| J | 桌面设备检测函数 | WebGL 渲染器含桌面 GPU 关键字、或设备无多点触控 → `true`，为真时 `history.back()` / 跳转空白页（"踢掉桌面设备"）；**手机上恒为 false** | 直接 `return false` |
| K | 底部 tab 点击 | `host.indexOf("ita")<0 \|\| (…)` 短路，使 tab 逻辑不执行 | 条件恒假 |
| L | 主组件挂载初始化 | `window.origin.search('ak')>0`（itak**e**o）才初始化数据/绑定 hashchange | 条件恒真 |
| M | 同一初始化内 | `location.host.indexOf("ke")<0` → `document.querySelector("div").innerHTML=''` | 条件恒假 |
| N | `store.checkUid`（激活码校验前置） | `host.match(/(eo\.c\|eo\.gi)/)` 才调用校验接口 | 正则改为 `/.*/g` |
| O | `c_alert` 弹窗库 `componentDidMount` | `host.match(/eo/gi)` 为真才渲染 取消/确定 按钮 | 条件恒真 |
| P | 激活码弹窗「确 定」 | `.verifyCodeTip img` 的 `src.indexOf("take")<0` → 提示"激活码错误"（原站图片地址含 i**take**o） | 条件恒假 |

> 补丁 J 说明：原站会把桌面浏览器"踢出"（返回上一页或跳到空白页），真机上该函数恒为 `false`。
> 镜像里改为恒 `false`，因此在电脑上用设备模拟也能正常使用；若希望与原站在桌面上的行为一致，把 J 处改回原判断即可。
>
> 补丁 N 说明：N 只是"是否发起校验"的域名前置条件；激活码是否有效**仍由 itakeo.com 后端判定**，
> 本镜像不包含也不绕过任何付费校验——`localhost` 下使用高级功能同样需要真实有效的激活码。

### 3. Service Worker（sw.js，补丁 Q + 缓存名升级）

原 sw.js 只缓存 URL 中含 `takeo` 的请求（原站恒真，本地恒假 → 离线不可用）。已去掉该条件，使缓存/离线行为与原站一致。
缓存名 `SW_NAME` 改为 `sw_itakeo_mirror_20261209b`（原站发版也是靠改这个名字清旧缓存）。
注意：sw.js 是 cache-first 策略，修改镜像文件后若看到旧内容，需像原作者发版那样改掉 sw.js 里的 `SW_NAME`，
或在浏览器 DevTools → Application → Service Workers 中 Unregister 并 Clear storage（原站同理）。

### 4. 后端 API 代理（server.js）

原站 5 个接口在服务端校验 `Origin` 必须为 `https://itakeo.com`，否则返回 `error`（浏览器无法伪造该头）。
`server.js` 把 `./check/`、`./gets/`、`./find/`、`./getWxTitle/`、`./getLinkHtml/` 透明转发到 `https://itakeo.com/wx/<同名>/?<原查询串>`，
仅改写 `Origin` / `Referer`，原样回传状态码/内容/类型：
激活码校验（`check`、`gets`/`find`）、链接标题与正文抓取（`getWxTitle`、`getLinkHtml`）等联网功能与原站一致。
接口本身与返回内容都来自 itakeo.com，若原站接口下线或变更，镜像相应功能也会同步失效。

### 5. 桌面浏览器兼容层（desktop.js / desktop.html，补丁 R，镜像新增）

原站列表项的跳转绑定的是 React `onTouchEnd`，桌面浏览器用鼠标点不进去（只有底部 4 个 tab 能切换）。
`desktop.js` 在**有鼠标指针**的环境里把 mousedown / mousemove / mouseup 转成 touchstart / touchmove / touchend
（序列与真机一致，click 的触发/吞掉规则也与真机一致）；宽屏 + 鼠标 + 顶层打开时先跳到 `desktop.html`，
由它用一个居中的 390×844 iframe 载入本页（页面内 `innerWidth` 与真机相同；窗口不够高时整体 `scale()` 缩放）。
`?noframe=1` 可跳过手机壳。**纯触屏设备（手机/平板）上不做任何改动**，与原站行为完全一致。

### 6. 朋友圈预置内容（seed.js，补丁 T，镜像新增）

原站默认只有几条好友动态，朋友圈看起来很空。`seed.js` 在**首次访问**时等原站初始化完成，
按原站自己的数据格式（IndexedDB `wx-store` / `keyval` → `datas`）追加 **20 条好友动态**（文字 / 单图 / 多图 / 链接卡片 / 视频号来源，
作者、点赞、评论人均为通讯录里的真实联系人，头像与通讯录一致，按 wxid 运行时匹配），然后重载一次让原站重新读取。
之后数据完全交给原站逻辑：点赞、评论、删除都按原站方式保存，`seed.js` 不再介入（用 `mirrorSeed` 标记记录已写入的条目 id，
删掉的动态不会补回，原有数据逐字节不变）。它不修改原站 JS/CSS，也不 monkey-patch 任何 API。

## 说明

- 镜像基于 2026-12-08 15:07 GMT 的在线文件：`main.b5ce07d1.js`（sha1 `209f2726a76d…`）、`main.43c4b117.css`（`f6082a1bfbed…`）、
  `index.html`（`b62dd4580ec4…`，2026-10-23）、`sw.js`（`4bcd835357a6…`，2026-09-28）。
  其余 124 个文件与在线版本逐字节一致（已逐个下载比对，含 `static/media/*`、`emoji/*`、`static/iconSprites*`、`qq_ava.js`、`upDate.html`）。
- 原站发版会在原地覆盖 `main.*.js/css` 并重新混淆（标识符变化、门控逻辑不变）；重建流程会校验在线文件指纹，
  不一致时明确报错而不是产出错误文件（见下）。
- 页面内的 `data-uuid` 等标识每次加载随机生成，原站亦然，属正常现象。
- 站内所有图片均为本地文件；JS 字符串表里的 `./NNN.jpg` 等条目仅作为内嵌 base64 图片的名称使用，在原站同样不对应任何可下载文件（抽样请求均为 404），页面渲染不受影响。

## 重新构建 / 验证

构建脚本在同级目录 `../itakeo-wx-build/`：

```
node download_pristine.js   # 重新下载在线 4 个核心文件到 pristine/ 与 pristine-first/（两份独立副本，必须一致）
node rebuild.js             # 校验 pristine/、pristine-first/ 的 sha1 与已知指纹一致
                            # → URL 本地化 → patch_final.js（A–P，每处校验出现次数）→ vm.Script 编译检查 → 写回本目录
                            #   → CSS/HTML/sw.js 本地化与注入 → 完成后需手动跑下面的 verify / 测试
node derive_v3.js <main.js> # 原站再次发版时：用解码器把 A–P 的"解码片段"反查到新混淆源码的精确匹配串（见脚本头注释）
node check.js <文件>         # 单文件语法检查
node diffsummary.js         # 列出原始文件与本目录产物的全部差异片段（JS 应恰为 9 处 URL + 16 处补丁；CSS 6；HTML 2；sw.js 2）
node verify_assets.js       # 逐个下载在线资源与本目录比对（124 个未改文件 + 4 个被改文件的 pristine 副本），应 0 PROBLEMS
node test_server.js         # server.js 自测（需先在 8081 启动一个临时实例）：静态文件逐字节、HEAD/404/400、
                            #   8 种路径穿越必须被拦截、API 代理返回与直连 itakeo.com 一致（32 项）
node test_server_robust.js  # 端口占用提示、客户端中途断开（静态/代理）服务不崩溃
```

`patch_final.js` 中每处补丁都用精确原文匹配并校验出现次数（E/F 为 2 处，其余 1 处；M 额外校验整段条件文本），任何一处不匹配都会中止。

验证（Chrome headless，iPhone UA，390×844@2x，原站 vs 本地各跑一遍后逐行比对）：
- 首页：47 个请求均 200；DOM 仅 `data-uuid` 随机值与本地化后的 CSS 地址不同；截图逐字节一致（282244 B）。
- 交互：底部 tab / 聊天 / 朋友圈 / 通讯录 / 设置 / 各类弹窗（含"自动获取链接"弹窗）的多步触控记录，以及弹窗库的打开/关闭/按钮渲染，与在线原站逐行一致。
- 联网流程：激活码校验（`check`、`gets`）、链接标题/正文抓取（`getWxTitle`、`getLinkHtml`）、文章页、朋友圈发布——接口调用序列与弹窗文案一致（仅服务器时间校准值有 ±1 s 抖动）。
- 发现页：扫一扫 / 听一听 / 看一看 / 搜一搜 / 视频号 / 直播 / 游戏 / 小程序 / 使用说明 9 项，页面状态与接口调用一致。
- 桌面环境：原站在真实 GPU 或无触摸环境下会跳转 `about:blank`（补丁 J 所在逻辑），本地在 4 种 GPU/触摸配置下均正常渲染；
  宽屏鼠标下 26 项（手机壳跳转/居中/缩放、鼠标点进 发现 / 朋友圈 / 通讯录 / 资料页 / 我 / 聊天并输入发送、拖动、`?noframe=1`、窄窗、800×600、iPhone 触摸不受影响）全部通过。
- 朋友圈预置：24 项（首访自动重载一次、13+20 条且按时间倒序、字段与通讯录一致、20 条全部显示、再次访问不重载不重复、
  点赞 / 取消 / 删除均持久化且不复活、老 profile 只追加且原数据逐字节不变、原站未初始化时不建库）全部通过。
