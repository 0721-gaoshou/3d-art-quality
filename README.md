# 3d-art-quality

**让 3D 场景、模型和道具看起来像成品，而不是粗糙积木的 AI 助手技能（Agent Skill）。** 适用于 Blender（bpy 脚本）、Three.js 和 Unity：几何细节、材质与 UV、灯光与渲染、角色与植被、LOD、导出验证，以及一套可复用的写实/风格化流程。`SKILL.md` 是核心规则，`references/` 是蒸馏笔记与参考项目索引，`examples/` 是可直接打开的 Blender 模板。

> 一份给 AI 助手读的 3D 美术质量手册：先白模/比例，再几何与材质，再光照与后期；渲染只在人工明确要求时做——不靠一个"秘诀"，靠四层叠加。
>
> 本 skill 仍在持续优化中：后续可能会把参考项目打通/融合以减少体积，也可能会继续补充优秀的项目。

---

## 核心逻辑（Core orchestration）

![核心逻辑：建模不渲染 → 打分迭代 → 人工要求才渲染](assets/core-loop.png)

1. **先定路线，再写代码（路线卡）**：开工前提示词里写清「路线卡」——按最小构成单位拆分（哪些部件独立、哪些合并及理由）、所有位置由尺寸计算、门窗等开口真正留空、故意穿插要申报距离、每个部件走直接网格还是人工建模经验（布料模拟、手工雕刻、修褶等）、每轮要交什么证据。路线一经确认，本轮**不得偷偷降级**成最省事的做法（一个 Cube 当整栋房子、一个圆锥当裙子、靠修改器假装细节）。需要换路线必须在循环日志写明理由并写进下一轮提示词。
2. **默认全程不渲染、不截图**（效率优先）：建模每一轮只用数据与数值检查——面数/边界、法线/UV、材质槽、headless 断言、穿模/尺寸/权重统计；不启动 Cycles/Eevee/Workbench/Three.js 渲染，也不做视口截图。每轮交**证据包**：物体列表/层级与每物体面数、总顶点/三角面/材质数、重复顶点/重叠面/法线、穿模与 AABB/三角面相交报告（故意插入逐条列出距离）、`.blend` 大小；布料路线另附参数表、冻结帧、钉固组、穿透数、腰/摆半径、褶皱数。**渲染/截图只在人工明确要求时才做**（每轮不渲染，完工后也不自动渲染）。
3. **建好打分 0–10**：按轮廓比例、**结构可编辑性**、几何细节、**连接完整性（穿模/重叠/缺口/法线）**、材质/UV、光照就绪、导出就绪七项打分，写清具体缺陷（哪里、什么问题、实测值）。任何捷径硬伤（单个图元冒充多部件结构、门窗贴在实心墙上、圆锥当裙子交付、残留动态修改器/碰撞体、未申报的大面积穿插、缺证据）总分**封顶 6 分**并列为第一缺陷。
4. **< 8 分 → 自动迭代**：每轮按固定格式写「下一轮提示词」——上轮分数、沿用路线卡、本轮必修（部件/位置/问题/改成什么/目标数值）、禁止捷径、联网搜索结论（技法、参考、参数范围、常见坑）——自动回到建模；改生成脚本而不是手改场景，清理后重建、出证据包、重打分。同一缺陷连续两轮没改善或分数持平，就换方法而不是继续微调参数；无需人工干预，除非特殊情况（缺资产/凭据、破坏性或花钱的选择、需求不明）。审美类判断记为「待人工确认」，不在 8 分以下卡住循环。
5. **≥ 8 分 → 停止循环**，等待下一轮需求；保留循环日志（轮次、分数、主要缺陷、改了什么、搜了什么、参数/文件大小、换路线记录），并列出待人工确认项。
6. **工程完工不自动渲染**：达到 8 分即停在建模完成、等待人工下一步。只有人工明确要求渲染（如「渲染 / 出图 / 看效果」）时，才单独输出「全力渲染提升画质」提示词——按工程定制物理水体反射、光晕/雾气/丁达尔光柱、贴图材质、HDRI/光线、相机与后期等，写清场景路径、相机、分辨率/采样、要开的特效与验收标准——并交给渲染阶段执行。建模循环里不渲染、不截图，也不悄悄切到渲染。

> 以上规则适用于建模循环里的**每一次修改**（首建、人工指导的修复、自动迭代轮次都一样）。路线卡、硬规则、证据包与循环日志的完整定义见 `SKILL.md` 的「Modeling loop」；拆分/穿插/证据细节见 `references/structure-and-clipping-playbook.md`；裙子/披风等垂坠物的直接建模 vs 布料模拟路线见 `references/cloth-and-garment-simulation.md`。

图示源文件：`assets/core-loop.html`（Claude 风格 HTML，改文案后用浏览器截图覆盖 `assets/core-loop.png` 即可）。

---

## 建模规则与技巧（概览）

> 完整版在 `SKILL.md` 与两篇 references；这里是把“模型要像人做的、别像 AI 堆的大块”落成可执行规则与常用做法。

### 1. 先拆结构，再补细节（反“大块”）

- AI 默认挑最省事的图元拼“看起来像”的东西——一个 Cube 当整栋房子。循环用**路线卡 + 捷径硬伤封顶 6 分**强制它走真实结构。
- **拆分原则**：需要单独控制（移动/替换/开门窗/做动画）的部件独立；不需要的才合并，并写明理由。Object 和 Face 是两回事——一个 Cube 有 6 个面，不等于建筑结构；拆分可以是独立物体，也可以是同一物体内独立网格岛。
- **两阶段**：① 最小结构单位（地板 → 四面墙及开口旁墙段 → 门窗框 → 屋顶 → 台阶、烟囱）② 最小装饰单位（把手、铰链、窗棂、窗台、檐口、屋脊、倒角）。
- 不要先生成整块再拆：已封闭的 Cube 很难干净切开（重叠面、法线、多余顶点）。

| 房屋部件 | 最小单位 |
| --- | --- |
| 地板 / 天花 | `Floor`、`Ceiling`（有厚度） |
| 墙体 | 前/后/左/右各一面、各有厚度；有洞口时拆 `门左`、`门右`、`门上方`（窗再加窗下墙段） |
| 门 | 门框、门板、门把手、门铰链（入户门可加猫眼、门锁、门槛） |
| 窗 | 窗框、窗玻璃、窗棂、窗台（可开启再加窗扇） |
| 屋顶 | 左右坡、屋檐、屋脊（可选瓦片、脊瓦） |
| 其他 | 台阶、烟囱、门廊、栏杆 |

### 2. 尺寸驱动 + 开口真正留空

- 先列参数表（墙厚 0.2 m、门 1.0×2.1、窗 0.9×1.2、窗台高 0.9 m……），每个部件的尺寸与位置都由参数推导；写**连接图**（接头、接触面、最小插入量）。
- 门洞、窗洞在拆墙时**真的空出来**，不是把门贴在实心墙前；布尔是最后手段，用后要查多边面、重叠面、法线、细分变形。
- 所有变换（缩放/旋转）在量尺寸和布料/碰撞之前应用掉；位置从参数算，不靠“看起来接上了”。

### 3. 穿插、重叠与倒角顺序

- **允许**：小量故意插入（门框沉入墙体 0.02–0.05 m 防漏光/缝隙），但必须逐条申报：哪两件、距离多少、为什么。
- **禁止**：共面重叠（Z-fighting）、大面积穿模（门板穿墙、窗框穿整墙、屋顶穿整屋）、未申报的内部穿模；内部看不见的交叉也要查。
- **顺序**：结构 → 对齐 → 留洞 → 穿模检查 → 小倒角 → 再检查 → 最后细分。倒角宽度会造成新的穿插，倒角和细分不能代替真实结构。
- **细分按需、不是默认**：简单物体和小道具保持低模（1–2 段倒角 + 加权法线 + 平滑着色即可），不跑 Subsurf；Subsurf（1–2 级、在声明的面数预算内）只给需要它的近景主角曲面。面数预算是上限，不是目标；路线卡写清每个物体的面数上限，每轮按上限报告。
- 只给渲染图不算完成：必须交数据证据包（见上）；线框、背面、内部、分件的检查用数据/射线/包围盒验证，截图/渲染只在人工要求出图时做。

### 4. 文件卫生与版本

- 拆件本身增加的体积有限；真正让文件变大的是倒角段数、细分级别、高清贴图、动画、多材质和备份。
- 清理：谨慎 Merge by Distance、删重叠面/孤立数据、法线朝外、清隐藏残留；报告顶点数、三角面数、材质数、重复顶点、重叠面、`.blend` 大小。
- 版本：**dev**（全拆可编辑）→ **game**（合并永不动的部件）→ **export**（清理并复检）；合并后在 `.blend` 里、导出后在目标引擎里各查一次（缩放、法线、剔除、碰撞）。

### 5. 垂坠衣物：直接网格 vs 人工建模经验

| 维度 | 直接网格（程序化） | 人工建模经验（布料模拟、手工雕刻、修褶等） |
| --- | --- | --- |
| 做法 | 环线 + 半径剖面 + 设计好的波浪褶 | 临时碰撞体 → 布料模拟 → 选帧冻结 → 像模型师一样选帧、清理、局部修褶/雕刻、加厚、细分 |
| 成本与可控 | 低、快、面数精确、可批量、可复现 | 高、要试参数、依赖 Blender 版本，但褶皱有物理依据、更接近手工做的 |
| 褶皱观感 | 褶是设计出来的，容易像光滑圆锥或假褶 | 自然垂坠、有受力逻辑，再局部修整，接近人工雕刻的褶皱 |
| 适用 | 低模、卡通、远景、批量资产、紧身裙、自带支撑的蓬蓬裙、动态角色、要求稳定可复现 | 近景主角、写实或半写实、长裙、想要自然垂坠 |
| 交付注意 | 面数可控，直接进 LOD/批量流程 | 模拟只是起点、不是成品；冻结成普通网格并删除碰撞体 |

> 人工建模经验不只有布料模拟：布料模拟是可复现的主力做法，手工雕刻/修褶、按经验选帧与清理同样属于这条路线；下面以布料模拟为例给出具体配方。

- **人工建模经验路线（以布料模拟为例）**：闭合圆锥作临时碰撞体（应用缩放、开 Collision）→ 带中心孔的环形面片（内径 = 腰围，径向 ≥48、环线 ≥12，初始不与圆锥相交）→ 顶圈顶点组建钉固组（权重全 1，`vertex_group_mass` 指它，`pin_stiffness` 0.9）→ Cloth（终版 quality 10 / 试跑 5–8，bending 0.1–0.3 轻薄多细褶、0.5–1.0 厚重少宽褶，褶皱堆叠时开自碰撞）→ headless 逐帧 `frame_set` 跑到稳定，按指标选帧 → 冻结成普通网格 → 删除碰撞体与源面片 → 清理、局部修褶、Solidify、最后 Subsurf、展开 UV → 命名 `SM_Char_<Name>_Cloth_<Piece>`。
- **常见失败**：掉得太快（缩放未应用/质量或重力极端）、整体滑落（钉固组缺失/权重不对/腰围大于圆锥顶）、穿进圆锥（碰撞距离或厚度太小/质量低/初始相交）、没有褶皱（弯曲刚度高、段数少、没有余量、圆锥底太宽）、只底部堆褶（quality 低、环距不均、没开自碰撞）、左右歪斜（初始环偏轴、权重不均）、炸开（碰撞距离相对厚度过大、`time_scale` 过高）、换版本结果不同（记录版本与参数，冻结后的网格才是交付）。
- **游戏/角色注意**：角色身上的裙子要做身体碰撞；静态模拟裙不适合会动的角色；控制面数预算；背景批量角色直接用直接网格更稳。
- **布料每轮必报**：参数表（旧值→新值、预期变化）、冻结帧、钉固组顶点数与权重、穿透点数、腰/摆半径、褶皱数、左右对称偏差、最大拉伸比、面数（纯数据；模拟前/中/冻结截图只在人工要求时做）。

### 6. Python 与 MCP 分工

- **Python（bpy headless）**：按尺寸表生成、批量、重跑、断言、导出，是可复现的来源；**MCP / 视口**：看线框、背面、内部、选中部件、查穿模、交互调参（截图/渲染仅在人工要求时做）。
- 两者都不改变建模判断：计划是“一个 Cube 房子”，谁做都还是 Cube；交互里改好的东西要回写 Python 脚本，下一轮从脚本重建。
- `bpy.ops` 常依赖选中状态，生成优先用数据 API（`bpy.data`、`bmesh`、`from_pydata`）；哪里加环线、倒角、支撑边是建模判断，要写进路线卡，不能指望脚本或 MCP 自己想到。

### 7. 人与 AI 的边界

- 人类提供**流程、路线与判断标准**（“用圆锥做临时碰撞，不要直接用圆锥当裙子”）；AI 负责执行、测量、批量、查穿模。
- 客观项归循环（穿模、权重、面数、统计、数值门槛）；主观项（“这褶皱好不好看”“弧度自然吗”“布线是否适合细分”）记为**待人工确认**，不在 8 分以下卡住循环，8 分时列入停止报告。

---

## 目录结构

```text
3d-art-quality/
├── SKILL.md                          # 核心规则（始终加载）：四层质量观、几何/材质/光照/角色/导出检查表、建模循环、工作流与提示词模板
├── README.md                         # 本文件
├── assets/
│   ├── core-loop.html                # 核心编排图示（HTML 源文件）
│   └── core-loop.png                 # 核心编排图示（README 用图）
├── scripts/
│   └── fetch-references.mjs          # 首次运行：按固定 commit 拉取 5 个参考项目到 references/<name>/
├── examples/blend/                   # Blender 模板
│   ├── whitebox-template.blend       # 通用白模 + 比例参考 + 集合结构
│   └── assembly-study.blend          # 小桌子装配示例（干净变换）
└── references/
    ├── blender-assembly-checklist.md # 连接图、边界/重叠检查、finalize/audit
    ├── blender-5x-api-and-qa.md      # Blender 5.x API、QA 档位、重导入验证、面数预算
    ├── lighting-and-lookdev.md       # 曝光、材质校验、相机、NPR
    ├── scene-package-and-asset-library.md # 场景包、命名、修改定位表、多 .blend 资产库
    ├── lod-export-matrix.md          # LOD 预算、导出验证矩阵、交付模板
    ├── character-reference-workflow.md # 参考设定图、匹配视角、基础头 + 重绘、绑定证据
    ├── structure-and-clipping-playbook.md # 最小构成单位拆分、尺寸驱动连接、穿插/重叠策略、文件卫生、证据包与 bpy 检查
    ├── cloth-and-garment-simulation.md # 直接网格 vs 人工建模经验（布料模拟、雕刻、修褶）、Blender 布料配方、失败对照表、数值检查、冻结/细化
    ├── edinburgh-distilled.md        # Edinburgh 蒸馏（管线、砌体、径流、湿路面、验证）
    ├── edinburgh-through-the-lens/INDEX.md   # 首次运行拉取的参考项目：Edinburgh 源码 + 测量数据 + 材质
    ├── treegen-distilled.md          # TreeGen Studio 植被生成器蒸馏
    ├── treegen-studio/INDEX.md       # 首次运行拉取的参考项目：TreeGen 完整源码 + Engines 套件
    ├── humanoit-distilled.md         # Humanoit 角色工艺蒸馏（相似度判定、头发、脸/身体/服装、引擎导出、HDRI）
    ├── humanoit/INDEX.md             # 首次运行拉取的参考项目：Humanoit 1.7.0 完整仓库
    ├── anime-pilot/INDEX.md          # 首次运行拉取的参考项目：anime-character-in-code + Clay 工程
    ├── anime-character-studio/INDEX.md # 首次运行拉取的参考项目：Blender 动漫角色 skill
    └── sources-and-licenses.md       # 全部来源、许可、commit、作者/来源/灵感表
```

仓库本身只有规则、脚本和模板（约 1 MB）；参考项目（合计约 1.4 GB 展开）不随仓库分发，首次运行时按固定 commit 从上游拉取。

## 首次运行：拉取参考项目

需要 Node.js 18+ 和一次联网。在 skill 根目录：

```sh
node scripts/fetch-references.mjs              # 拉取全部 5 个项目到 references/<name>/
node scripts/fetch-references.mjs edinburgh    # 只拉某一个（可选：treegen humanoit anime-pilot anime-character-studio）
node scripts/fetch-references.mjs --force      # 强制重新下载
node scripts/fetch-references.mjs --list       # 查看项目、固定 commit 和下载地址
node scripts/fetch-references.mjs edinburgh --assets   # 顺带运行 tools/assets.py 下载 Poly Haven 材质（≈300 MB）
```

| 项目 | 固定版本 | 拉取后位置 | 拉取后怎么用 |
| --- | --- | --- | --- |
| [Edinburgh Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens)（w1379） | `1bc5166` | `references/edinburgh-through-the-lens/`（源码、文档、`survey/` 34 MB、`sound/` 14 MB、字体） | `python tools/assets.py` 下载并校验 68 个 Poly Haven 材质（≈300 MB）；`pip install -r requirements.txt` + Blender 5.2 → `python tools/build.py prepare` / `prints` |
| [TreeGen Studio / ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) v2.33.0（SamG-Coder） | `00129e3` + 发行包 `TreeGen-Engines.zip` | `references/treegen-studio/`（完整源码 `src/`、`editor/`、`plugins/`、`docs/`、`examples/`、`test/` + 套件 `dist/TreeGen.html`、`dist/blender/`、离线 HTML 文档） | 浏览器打开 `dist/TreeGen.html` 直接建模导出；Blender 4.3+ 装 `plugins/blender/treegen.py`；引擎插件按需 |
| [Humanoit](https://github.com/azakhary/humanoit) 1.7.0（azakhary） | `9590657` | `references/humanoit/`（完整仓库：`src/`、`public/`、`docs/`、12 个角色 skill、`mcp/`、`tests/` 等） | `npm ci` → `npm run setup:local`（接受出版商条款，下载约 83 MB 角色数据）→ `npm run dev` → http://localhost:5848/editor |
| [anime-pilot](https://github.com/andrewtdiz/anime-pilot)（andrewtdiz） | `acd77b1` | `references/anime-pilot/`（`SKILL.md`、`references/`、`scripts/compare.py` + Clay 工程 `clay.json`、`models/`、`src/`、`assets/`、`prompt/`） | `python scripts/compare.py` 需要 Pillow；`clay run` 需要另装 Clay CLI 0.5.8 |
| [anime-character-studio](https://github.com/ycwdjb599-hub/anime-character-studio)（TY） | `51093bd` | `references/anime-character-studio/`（`SKILL.md`、`references/`、`scripts/`、`assets/` + 仓库 `docs/`、`tests/`） | `python scripts/studio.py doctor` 需 Python 3.10+ 与 FFmpeg；`portrait.py`/`review.py` 需 Blender 5.1.2+ |

拉取完成后全部本地可用、可离线（`fetch-references.mjs` 只在拉取时联网；各项目自己的依赖安装也需要一次联网）。每个 `references/<name>/INDEX.md` 写有该项目的许可、内容清单和具体用法。

## 参考项目来源与许可

| 来源 | 作者 | 许可 | 拉取位置 |
| --- | --- | --- | --- |
| [Edinburgh Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens) | w1379 | 代码/文档 MIT；原创模型与渲染 CC BY 4.0；第三方数据按 `THIRD_PARTY.md` | `references/edinburgh-through-the-lens/` |
| [TreeGen Studio / ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) v2.33.0 | SamG-Coder | MIT（`tree-prompt/` 含 BERT-Tiny，Apache-2.0） | `references/treegen-studio/` |
| [Humanoit](https://github.com/azakhary/humanoit) 1.7.0 | Avetis Zakharyan（azakhary） | 代码与文档 MIT；`public/` 二进制/美术与角色模型/数据不在授权内（仅本地拉取使用，不再分发） | `references/humanoit/` |
| [anime-pilot](https://github.com/andrewtdiz/anime-pilot) | Andrew DiZenzo（andrewtdiz） | MIT（`prompt/` 参考图除外，仅本地拉取使用） | `references/anime-pilot/` |
| [anime-character-studio](https://github.com/ycwdjb599-hub/anime-character-studio) | TY（ycwdjb599-hub） | MIT 仅限 skill 文件；示例美术/渲染/模型不在授权内 | `references/anime-character-studio/` |
| 开源 Blender skills | arjun988、EL4CTEO、capybala18、ProfRino、grapeot | 见来源表（部分无许可，仅取思路） | 蒸馏进 `SKILL.md` 与各 references |
| Windpost（本地参考项目） | 未知（作者不明） | 仅本地引用，未再分发 | `SKILL.md` 中的脚本路径参考 |

逐项 commit、许可、收录/省略清单、**作者·来源·灵感**表见 [`references/sources-and-licenses.md`](references/sources-and-licenses.md)。规则与蒸馏笔记均为自行改写；拉取到本地的项目文件保留其上游 `LICENSE` / `NOTICE` / `THIRD_PARTY.md`。

## 怎么用

- **作为 Agent Skill 安装**：把整个 `3d-art-quality/` 目录放进 `~/.agents/skills/`（Codex 等）或 `~/.claude/skills/`（Claude Code），助手会在做 3D 任务时自动加载 `SKILL.md`；也可以直接把 `SKILL.md` 和需要的 `references/` 文件发给助手。首次需要参考项目源码时运行 `node scripts/fetch-references.mjs`。
- **作为手册阅读**：先读 `SKILL.md` 的「The four layers」和「Workflow for a new 3D task」，再按需查 `references/`。
- **Blender 模板**：直接用 Blender 打开 `examples/blend/whitebox-template.blend` 或 `assembly-study.blend` 起稿。
- 技能约定：开始一个新的 3D 任务前，助手会先输出一份详细的 **pre-work prompt**（含路线卡：最小单位拆分、尺寸驱动、穿插策略、直接建模或人工建模经验、每轮证据）并等待确认；建模阶段**不渲染、不截图**（效率优先），每一轮修改都必须遵守硬规则并交数据证据包；模型建好后按七项指标打分（0–10，捷径硬伤封顶 6 分）：不到 8 分按固定骨架写下一轮提示词（含路线卡与禁止项）+ 联网搜索资料，自动迭代（同一缺陷两轮无改善就换方法，无需人工干预，除非特殊情况）；达到 8 分停止循环并等待下一轮需求（列出待人工确认的审美项），**不自动渲染**。只有人工明确要求渲染时，才输出并执行「全力渲染提升画质」阶段（物理水体反射、光晕雾气、丁达尔效应、贴图材质与光线等，按工程定制）。

## 让 Agent 安装（复制这段提示词）

把下面任意一段贴给你的 AI 助手（Codex / Claude Code / Capy / 其他支持 Agent Skill 的助手），它会把本仓库装成 skill。

**Codex（`$skill-installer`）**

```text
请用 $skill-installer 安装以下 GitHub 仓库的同名技能：
仓库 0721-gaoshou/3d-art-quality
位置：仓库根目录（SKILL.md 在根）
```

**通用 / Claude Code / Capy（命令行安装）**

```text
请把 3d-art-quality 安装为我的 Agent Skill：
克隆 https://github.com/0721-gaoshou/3d-art-quality（国内可用 https://gitee.com/aaa0721gaoshou/3d-art-quality）到 ~/.claude/skills/3d-art-quality（Codex 用 ~/.agents/skills/3d-art-quality，Capy 用 ~/.capy/drive/<user>/skills/3d-art-quality），
确认 3d-art-quality/SKILL.md 存在，然后读一遍 SKILL.md 并告诉我技能已就绪。
```

**不安装、直接读**

```text
请先读 https://github.com/0721-gaoshou/3d-art-quality 的 SKILL.md，把它当作本次 3D 任务的规范；需要细节时再查 references/ 下对应的文件；需要参考项目源码时先运行 node scripts/fetch-references.mjs。
```

## 致谢 / Credits

Edinburgh Through-the-Lens（w1379）— 街景尺度的写实技术栈与重开验证；TreeGen Studio（SamG-Coder）— 植被生成套件；Humanoit（Avetis Zakharyan）— 角色编辑器工艺、相似度判定与引擎导出；anime-pilot（Andrew DiZenzo）— 代码化动漫角色与卡通着色；anime-character-studio（TY）— Blender 动漫角色工作流；arjun988、EL4CTEO、capybala18、ProfRino、grapeot — 早期 Blender skill 规则；Windpost 项目 — 原始管线与角色脚本。本技能在整理与蒸馏过程中使用了 AI 助手 Capy 的协助。

---

## English

**A skill that makes 3D scenes, models and props look finished instead of rough or blocky.** Works with Blender (bpy scripts), Three.js and Unity. `SKILL.md` holds the core rules (four layers: geometry detail, baked data + materials, lighting and post-processing, iteration loop; checklists for geometry, materials, characters, rigging, LOD and export; the score-gated modeling loop; workflow and a pre-work prompt template). `references/` holds the distilled notes and one INDEX per reference project; `examples/blend/` holds two openable Blender templates.

## Core orchestration


1. **Route card before code**: the pre-work prompt commits to the decomposition (minimal units, independent vs merged parts with reasons), dimension-driven placement, truly open openings, declared intentional insertions, per-part route (direct mesh vs human modeling craft — cloth simulation, sculpting, hand refinement) and per-round evidence. A committed route may not be silently downgraded during the loop (one Cube as the house, one Cone as the skirt, modifiers faking detail); a route change must be justified in the loop log and restated in the next prompt.
2. **No renders and no screenshots by default** (efficiency first): every modeling round verifies with data and numeric checks only — counts/bounds, normals/UVs, material slots, headless asserts, clipping/dimension/weight stats; do not start Cycles/Eevee/Workbench/Three.js renders and do not capture viewport screenshots. Every round ships an **evidence pack**: object list/hierarchy with per-object tri counts, totals, duplicate vertices/overlapping faces/normals, clipping report (AABB + triangle overlap; intentional insertions with distance), `.blend` size; cloth rounds add parameters, frozen frame, pin group, penetration count, hem/waist radii and fold count. **Renders and screenshots happen only when the human explicitly asks** — never per round, never automatically at completion.
3. **Score the built model 0–10** on seven criteria — silhouette & proportion, **structure & editability**, geometric detail, **connection integrity**, material/UV readiness, lighting readiness, export readiness — naming each defect with location and measured value. A shortcut defect (one primitive for a multi-part structure, door/window pasted on a solid wall, cone shipped as a skirt, live modifier/collider left in the deliverable, undeclared large penetration, missing evidence) caps the score at ≤ 6 and is listed first.
4. **Score < 8 → iterate automatically**: each round writes the next-round prompt in a fixed skeleton — last score, carried-over route card, must-fix list (part/location/problem/change/target number), forbidden shortcuts, **web search** findings (technique, reference, parameter range, pitfalls) — then edits the generator script (not the `.blend`), rebuilds, cleans, produces the evidence pack and rescores. If the same defect survives two rounds or the score is flat, switch approach instead of nudging numbers. No human intervention unless there is a real blocker (missing asset/credential, destructive or spend-bearing choice, ambiguous requirement); taste calls are recorded as open human checks and never stall the loop below 8.
5. **Score ≥ 8 → stop the loop** and wait for the next requirement; keep a loop log (round, scores, top defects, what changed, what was searched, parameters/file size, route changes) and list the open human checks.
6. **No automatic render at completion**: stop at modeling complete (score ≥ 8) and wait for the human. Only when the human explicitly asks for renders, write a separate "render at full quality" prompt tailored to the project: physical water reflections, bloom/halos, mist and Tyndall light shafts, textures/materials, HDRI/lighting, camera and post; include scene path, cameras, resolution/samples, effects to enable and the acceptance check — then run or hand it to the render pass. The modeling loop never renders or silently switches to rendering.

> Every rule above applies to **every modification** made in the modeling loop (first build, human-guided fix, automatic round). Full definitions live in `SKILL.md` → "Modeling loop"; structure/clipping detail in `references/structure-and-clipping-playbook.md`; drapery and cloth-simulation route in `references/cloth-and-garment-simulation.md`.

## Modeling rules and techniques (summary)

- **Decompose before you detail.** Split what needs independent control (walls per side, wall segments around openings, door frame/panel/handle/hinge, window frame/glass/muntin/sill, roof halves/eaves/ridge); merge only with a stated reason. One primitive is never a multi-part structure; Object ≠ Face (a Cube has six faces, not a building). Build minimal structural units first, minimal decorative units second — never split an already-closed block.
- **Dimensions drive placement; openings are truly open.** Declare a parameter table (wall thickness, door/window size, sill height…), derive every span from it, keep a connection map. Openings are left empty when splitting walls; Booleans are a last resort and must be audited. Apply scale/rotation before measuring or simulating.
- **Clipping policy and order.** Intentional insertions (frame sunk 0.02–0.05 m into a wall) are allowed only when declared with part pair, distance and reason. Coplanar faces, large cross-penetration and undeclared internal clipping are defects. Order: structure → align → openings → clipping check → small bevels → check again → subdivision last. **Subdivision is conditional, not default**: simple objects and small props stay low-poly (1–2 bevel segments, weighted normals, smooth shading); reserve Subsurf (1–2 levels, inside the declared triangle budget) for close-up hero curved surfaces. Budgets are upper limits, never face-count targets — declare per-object caps on the route card and report counts against them. Wireframe, back, interior and part-isolation checks are required (verify numerically; use captures only when the human asks for renders) — a render hides problems.
- **Hygiene and versions.** Splitting costs little; bevel segments, subdivision, high-res textures, animation and many materials cost most. Clean duplicates/overlaps/orphans, recalc normals, report counts and `.blend` size. Keep dev (split) → game (merged) → export (cleaned) versions and re-check after merge and after export.
- **Drapery — direct mesh or human modeling craft (cloth simulation, sculpting, hand refinement).** Direct mesh (rings, radius profile, designed folds) for low-poly, cartoon, far, batch, tight/puffy, dynamic characters or reproducibility. Human modeling craft for close-up heroes, long skirts and natural drape — cloth simulation is the reproducible core, followed by human-style frame choice, cleanup and fold touch-ups: temporary closed cone collider (scale applied, Collision on) → annulus with a real centre hole → pinned waist vertex-group → Cloth (quality 10 final, bending 0.1–0.3 light / 0.5–1.0 heavy, self-collision when folds stack) → step frames headless → freeze to a plain mesh → delete collider and source sheet → refine folds, solidify, subdivide last, unwrap UVs. Simulation is a base, never the deliverable; record parameters and the frozen frame. Start bands and the full failure table (falls fast, slides off, pokes through, no folds, clumps, lopsided, explodes, version drift) are in `references/cloth-and-garment-simulation.md`.
- **Python vs MCP.** Python/bpy generates from dimensions, batches, reruns, asserts and exports; MCP/viewport inspects wireframe/back/interior and nudges. Neither supplies modeling judgement — back-port interactive fixes into the script; `bpy.ops` depends on selection state, so prefer data APIs and put edge-loop/bevel decisions on the route card.
- **Human boundary.** Humans supply the route, process and acceptance criteria; the AI executes, measures, batches and checks. Objective checks (clipping, weights, counts, stats) belong to the loop; taste ("are these folds pretty", "does this curve read naturally", "is this topology good for subdivision") is an open human check listed at ≥ 8, never a reason to stall below 8.


> This skill is still being refined: the reference projects may later be connected or merged to reduce size, and more good projects may be added.

The repository itself is small (~1 MB of rules, scripts and templates). The reference projects are **not** stored here — on first run `scripts/fetch-references.mjs` downloads each one from its upstream repository at a pinned commit into `references/<name>/`:

```sh
node scripts/fetch-references.mjs              # fetch all five projects (Node 18+, internet once)
node scripts/fetch-references.mjs treegen      # or just one: edinburgh treegen humanoit anime-pilot anime-character-studio
node scripts/fetch-references.mjs --list       # show pinned sources and destinations
node scripts/fetch-references.mjs --force      # re-download
node scripts/fetch-references.mjs edinburgh --assets   # also run tools/assets.py (Poly Haven materials, ~300 MB)
```

| Project | Pinned version | Fetched into | Then |
| --- | --- | --- | --- |
| [Edinburgh Through-the-Lens](https://github.com/w1379/Edinburgh-Through-the-Lens) (w1379) | `1bc5166` | `references/edinburgh-through-the-lens/` (source, docs, `survey/` 34 MB, `sound/` 14 MB, fonts) | `python tools/assets.py` fetches and verifies the 68 Poly Haven files (~300 MB); `pip install -r requirements.txt`, Blender 5.2, `python tools/build.py prepare` / `prints` |
| [TreeGen Studio / ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) v2.33.0 (SamG-Coder) | `00129e3` + release `TreeGen-Engines.zip` | `references/treegen-studio/` (full source `src/`, `editor/`, `plugins/`, `docs/`, `examples/`, `test/` + kit `dist/TreeGen.html`, `dist/blender/`, offline HTML docs) | Open `dist/TreeGen.html` in Chrome/Edge; Blender 4.3+ for `plugins/blender/treegen.py`; engine plugins as needed |
| [Humanoit](https://github.com/azakhary/humanoit) 1.7.0 (azakhary) | `9590657` | `references/humanoit/` (full repo: `src/`, `public/`, `docs/`, 12 character skills, `mcp/`, `tests/`, …) | `npm ci` → `npm run setup:local` (publisher terms, ~83 MB character data) → `npm run dev` → http://localhost:5848/editor |
| [anime-pilot](https://github.com/andrewtdiz/anime-pilot) (andrewtdiz) | `acd77b1` | `references/anime-pilot/` (`SKILL.md`, `references/`, `scripts/compare.py` + Clay project `clay.json`, `models/`, `src/`, `assets/`, `prompt/`) | `scripts/compare.py` needs Pillow; `clay run` needs Clay CLI 0.5.8 |
| [anime-character-studio](https://github.com/ycwdjb599-hub/anime-character-studio) (TY) | `51093bd` | `references/anime-character-studio/` (`SKILL.md`, `references/`, `scripts/`, `assets/` + repo `docs/`, `tests/`) | `scripts/studio.py doctor` needs Python 3.10+ and FFmpeg; `portrait.py`/`review.py` need Blender 5.1.2+ |

After the fetch everything is local and works offline (installing each project's own dependencies needs network once). Each `references/<name>/INDEX.md` records the project's license, contents and exact commands.

Licenses: Edinburgh — MIT code/docs, CC BY 4.0 original models/renders, third-party data per `THIRD_PARTY.md`; TreeGen — MIT (`tree-prompt/` Apache-2.0 BERT-Tiny); Humanoit — MIT code/docs only, `public/` binaries/artwork and character data excluded (fetched locally, not redistributed); anime-pilot — MIT except `prompt/` drawings (fetched locally, not redistributed); anime-character-studio — MIT skill files only. Full commits, licenses and the author/source/inspiration table: [`references/sources-and-licenses.md`](references/sources-and-licenses.md). Distilled notes are rewritten in our own words. Compiled with assistance from Capy.

**Install**: copy this folder into `~/.agents/skills/` or `~/.claude/skills/`, or hand `SKILL.md` (plus the references you need) to your assistant. When a reference project's source is needed, run `node scripts/fetch-references.mjs`.

**Working agreement**: before a new 3D task the assistant outputs a detailed pre-work prompt (including the route card) and waits for confirmation; during modeling it does **not** render or screenshot (efficiency first) and every round obeys the hard rules and ships the data-only evidence pack; when the model is built it scores it 0–10 on seven criteria (shortcut defects cap at 6) — below 8 it writes the next-round prompt in a fixed skeleton (route card and prohibitions carried over) plus a web search for the specific problems and iterates without human intervention unless there is a real blocker or the same defect survives two rounds (then switch approach); at 8 or above it stops, logs the round and lists open human checks — it does **not** render automatically. Only when the human explicitly asks for renders does it run the render pass and write a separate "render at full quality" prompt tailored to the project (physical water reflections, bloom/halos, mist and Tyndall light shafts, textures/materials and lighting, etc.).

**Ask your agent to install it** — paste one of these prompts into Codex, Claude Code, Capy or any Agent Skill host:

```text
Install the Agent Skill "3d-art-quality" from https://github.com/0721-gaoshou/3d-art-quality
(mirror: https://gitee.com/aaa0721gaoshou/3d-art-quality) into ~/.claude/skills/3d-art-quality
(Codex: ~/.agents/skills/3d-art-quality; Capy: ~/.capy/drive/<user>/skills/3d-art-quality).
Confirm 3d-art-quality/SKILL.md exists, read SKILL.md, and tell me the skill is ready.
```

```text
Read https://github.com/0721-gaoshou/3d-art-quality/blob/main/SKILL.md and use it as the spec for this 3D task;
open the matching file under references/ when you need detail; run node scripts/fetch-references.mjs when you need a reference project's source.
```
