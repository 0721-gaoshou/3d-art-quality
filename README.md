# 3d-art-quality

**让 3D 场景、模型和道具看起来像成品，而不是粗糙积木的 AI 助手技能（Agent Skill）。** 适用于 Blender（bpy 脚本）、Three.js 和 Unity：几何细节、材质与 UV、灯光与渲染、角色与植被、LOD、导出验证，以及一套可复用的写实/风格化流程。`SKILL.md` 是核心规则，`references/` 是蒸馏笔记与参考项目索引，`examples/` 是可直接打开的 Blender 模板。

> 一份给 AI 助手读的 3D 美术质量手册：先白模/比例，再几何与材质，再光照与后期，最后渲染对照迭代——不靠一个"秘诀"，靠四层叠加。
>
> 本 skill 仍在持续优化中：后续可能会把内嵌的参考项目打通/融合以减少体积，也可能会继续补充优秀的项目。

---

## 核心逻辑（Core orchestration）

![核心逻辑：建模不渲染 → 打分迭代 → 完工全力渲染](assets/core-loop.png)

1. **建模阶段不渲染**（效率优先）：只用数据与视口级检查——面数/边界、法线/UV、材质槽、headless 断言、线框/实体截图；不启动 Cycles/Eevee/Three.js 渲染。
2. **建好打分 0–10**：按轮廓比例、几何细节、材质/UV、光照就绪、导出就绪打分，并写清具体缺陷（哪里、什么问题），不写空泛结论。
3. **< 8 分 → 自动迭代**：给出模型优化建议 + **联网搜索**（技法、参考、参数范围、常见坑），把「建议 + 搜索结论」当成下一轮提示词，自动回到建模；无需人工干预，除非特殊情况（缺资产/凭据、破坏性或花钱的选择、需求不明）。
4. **≥ 8 分 → 停止循环**，等待下一轮需求；保留循环日志（轮次、分数、主要缺陷、改了什么、搜了什么）。
5. **工程完工 → 单独输出「全力渲染提升画质」提示词**：按工程定制物理水体反射、光晕/雾气/丁达尔光柱、贴图材质、HDRI/光线、相机与后期等，写清场景路径、相机、分辨率/采样、要开的特效与验收标准，交给渲染阶段执行——建模循环里不悄悄切到渲染。

图示源文件：`assets/core-loop.html`（Claude 风格 HTML，改文案后用浏览器截图覆盖 `assets/core-loop.png` 即可）。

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
| Windpost（本地参考项目） | 丰川祥子 | 仅本地引用，未再分发 | `SKILL.md` 中的脚本路径参考 |

逐项 commit、许可、收录/省略清单、**作者·来源·灵感**表见 [`references/sources-and-licenses.md`](references/sources-and-licenses.md)。规则与蒸馏笔记均为自行改写；拉取到本地的项目文件保留其上游 `LICENSE` / `NOTICE` / `THIRD_PARTY.md`。

## 怎么用

- **作为 Agent Skill 安装**：把整个 `3d-art-quality/` 目录放进 `~/.agents/skills/`（Codex 等）或 `~/.claude/skills/`（Claude Code），助手会在做 3D 任务时自动加载 `SKILL.md`；也可以直接把 `SKILL.md` 和需要的 `references/` 文件发给助手。首次需要参考项目源码时运行 `node scripts/fetch-references.mjs`。
- **作为手册阅读**：先读 `SKILL.md` 的「The four layers」和「Workflow for a new 3D task」，再按需查 `references/`。
- **Blender 模板**：直接用 Blender 打开 `examples/blend/whitebox-template.blend` 或 `assembly-study.blend` 起稿。
- 技能约定：开始一个新的 3D 任务前，助手会先输出一份详细的 **pre-work prompt** 并等待确认；建模阶段**不渲染**（效率优先），模型建好后打分（0–10）：不到 8 分就给出优化建议并联网搜索资料，把建议当成下一轮提示词自动迭代（无需人工干预，除非特殊情况）；达到 8 分停止循环并等待下一轮需求。工程完工后再单独输出「全力渲染提升画质」的提示词（物理水体反射、光晕雾气、丁达尔效应、贴图材质与光线等，按工程定制）。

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

![Core orchestration: no renders while modeling → score-gated iteration → full-quality render](assets/core-loop.png)

1. **No renders while modeling** (efficiency first): verify with data and viewport-level checks only — counts/bounds, normals/UVs, material slots, headless asserts, wireframe/solid captures; do not start Cycles/Eevee/Three.js renders.
2. **Score the built model 0–10** against silhouette/proportion, geometry detail, material/UV readiness, lighting readiness and export readiness; write the score and the specific defects (what and where), not a vague verdict.
3. **Score < 8 → iterate automatically**: concrete model fixes + a **web search** (techniques, references, parameter ranges, known pitfalls); feed the suggestions + findings as the next round's prompt and go back to modeling — no human intervention unless there is a real blocker (missing asset/credential, destructive or spend-bearing choice, ambiguous requirement).
4. **Score ≥ 8 → stop the loop** and wait for the next requirement; keep a loop log (round, score, top defects, what changed, what was searched).
5. **Project finished → write a separate "render at full quality" prompt** tailored to the project: physical water reflections, bloom/halos, mist and Tyndall light shafts, textures/materials, HDRI/lighting, camera and post; include scene path, cameras, resolution/samples, effects to enable and the acceptance check. Hand it to the render pass — the modeling loop never silently switches to rendering.

Diagram source: `assets/core-loop.html` (Claude-style HTML; re-screenshot over `assets/core-loop.png` after editing).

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

**Working agreement**: before a new 3D task the assistant outputs a detailed pre-work prompt and waits for confirmation; during modeling it does **not** render (efficiency first); when the model is built it scores it 0–10 — below 8 it writes optimization suggestions, runs a web search for the specific problems, and feeds the suggestions as the next round's prompt, iterating without human intervention unless there is a real blocker; at 8 or above it stops and waits for the next requirement. After the project is finished it writes a separate "render at full quality" prompt tailored to the project (physical water reflections, bloom/halos, mist and Tyndall light shafts, textures/materials and lighting, etc.).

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
