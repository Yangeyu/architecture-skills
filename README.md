# Architecture Skills

面向阅读、修改、评估与人机协作的三个 Skill：同仓维护，按需加载，协同演进。

| Skill | 职责 | 典型场景 |
| --- | --- | --- |
| [architecture-co-design](skills/architecture-co-design/SKILL.md) | 从核心需求形成职责、协作、执行与副作用边界，用样本和变化收敛方案 | 新功能设计、模块归属、日志与执行边界、扩展方向、修改牵连 |
| [structure-expression](skills/structure-expression/SKILL.md) | 将设计落实为可阅读、维护和扩展的目录、组装与行为 | 成员集合、各层函数组合、数据与日志、语义留白、Graph 转移 |
| [architecture-review](skills/architecture-review/SKILL.md) | 依据现有偏好与项目约定评估实现，以真实链路、反证和变化推演形成结论，默认只读 | 架构体检、偏好匹配、模块边界、隔离解耦、变更影响 |

## 配合方式

- 需求、职责或边界尚未明确：共创负责收敛，结构 Skill 提供设计依据。
- 已确认方案并开始实现：结构 Skill 指导表达，不重复启动完整架构讨论。
- 局部可读性调整：可以单独使用结构 Skill。
- 发现需要改变职责或扩大范围：只重新讨论受影响的决策。

共同使用时，复用同一份调查、设计样本与阅读/变更推演，不重复执行两套完整流程。结构偏好不自动推翻已确认方案，也不替代实际项目约束。

共创和结构表达可独立使用。评估 Skill 复用它们的设计依据，不复制偏好规则、不充当管理层；配套 Skill 不可用时，明确个人偏好覆盖缺口，仍可依据用户提供的原则与项目约定评审。`references/` 根据各自 `SKILL.md` 的条件加载，不默认一次读完。

评估先交付证据与最小调整方向，不自动改代码或写报告。只有需要协商职责或关键取舍时才衔接共创，授权实施后使用结构表达；已有调查与推演不重复执行。实际风险、偏好偏离、可选改善和待核实项分别报告，不用总分掩盖差异。

新建功能从一条完整场景建立结构，改进现有功能时将新增能力融入合理的职责与契约，按实际问题调整边界。
各层优先用函数组合表达逻辑关系，用空行组织语义区段，以完整行为逐层展开；
局部算法、资源和异常边界使用清楚的直接实现。日志同时参与架构设计和流程表达，
区分业务事实、执行观测、上下文与可靠记录；应用统一日志入口与执行作用域配合，按需求复用已有能力。
多步骤实施用 TODO 跟踪实际进展，验证聚焦真实行为与重要风险。

工具选用原则见 [结构表达](skills/structure-expression/SKILL.md)：简单操作直接表达，通用能力优先复用成熟实现，
具体库由项目约定、实际依赖与行为契约决定。示例展示字段映射、工具库和流程组合的协作。
本仓库不提供强制 Pipeline DSL 或 Workflow Runtime；具体组合 API 沿用项目契约，不因示例而引入执行框架。

## 目录

```text
skills/
├── architecture-co-design/
│   ├── SKILL.md
│   ├── agents/openai.yaml
│   └── references/
│       ├── dialogue-examples.md
│       └── design-agreement.md
├── structure-expression/
│   ├── SKILL.md
│   └── references/
│       ├── flow-expression.md
│       ├── graph-expression.md
│       └── module-organization.md
└── architecture-review/
    ├── SKILL.md
    └── references/review-report.md
scripts/check.py                # 无第三方依赖的基础文档检查
tests/evaluation.md             # 手动行为验证场景，不是自动通过的测试
tests/architecture-review.md    # 评估分类与防误报的行为验证场景
```

## 安装到本地 skills 目录

推荐克隆仓库，再将需要的 Skill 目录分别链接到 `~/.agents/skills/`；完整使用个人偏好评估时安装三个。仓库是唯一维护源，安装目录只负责加载。

```sh
gh repo clone Yangeyu/architecture-skills
cd architecture-skills
python3 scripts/check.py
```

以下命令适用于 macOS / Linux 的首次完整安装，要求三个目标名称尚未安装。它会先检查冲突，不覆盖已有目录或链接。已有安装只补充缺少的名称即可（修改下面两处循环的名称列表）；需要替换的安装应先备份到 `~/.agents/skills/` 之外，再执行。

```sh
(
  set -eu
  repo="$(pwd -P)"
  destination="$HOME/.agents/skills"
  mkdir -p "$destination"

  for name in architecture-co-design structure-expression architecture-review; do
    test -f "$repo/skills/$name/SKILL.md"
    if [ -e "$destination/$name" ] || [ -L "$destination/$name" ]; then
      printf '目标已存在，请先检查并备份：%s\n' "$destination/$name" >&2
      exit 1
    fi
  done

  for name in architecture-co-design structure-expression architecture-review; do
    ln -s "$repo/skills/$name" "$destination/$name"
  done
)
```

安装后确认客户端技能目录中出现所安装的名称，并分别尝试加载主文件及参考文档。客户端可能需要刷新或重启；本仓库不假定所有客户端都支持符号链接。

如果客户端不支持链接，在备份旧安装后复制 `skills/<name>/` 到配置目录。仍只编辑仓库文件，更新时重新安装，避免维护两份不同内容。

### 调用与客户端配置

- 手动入口：`/architecture-co-design`、`/structure-expression`、`/architecture-review`（客户端支持斜杠调用时）。
- 三个 Skill 当前的 frontmatter 都允许自动调用，并保留手动入口。
- 评估示例：`/architecture-review 检查 commands 的职责、依赖与新增成员的修改范围，按我的结构偏好评估，只报告不修改。`
- 变更示例：`/architecture-review 评估当前未提交改动及必要调用方，区分新增风险、偏好偏离和原有问题。`
- 本机 Harness 使用 `SKILL.md` 的 `disable-model-invocation` 与 `user-invocable` 字段。
- `architecture-co-design/agents/openai.yaml` 是迁移前已有的 Codex 配置，原样保留；它不能替代 Harness 的 frontmatter 配置。

### 更新与卸载

在仓库中执行：

```sh
git pull --ff-only
python3 scripts/check.py
```

链接安装会指向更新后的仓库文件；运行中的客户端仍可能缓存内容，需要重新加载。仓库有未提交修改时，先检查并处理这些修改，不使用强制重置覆盖它们。

不要移动或删除仓库后继续保留旧链接。卸载时先确认目标确实是本仓库的符号链接，再用 `unlink` 移除链接；不要递归删除仓库源文件。需要回退时，恢复安装前保留的备份。

## 维护与验证

1. 只在 `skills/` 下维护 Skill 正文、参考文档和客户端配置。
2. 原则与默认取向的实质改变应单独说明理由，不借精简悄悄弱化设计主张。
3. 跨 Skill 的修改同时检查协作边界，避免重复询问、重复推演或结构偏好越权。
4. 运行 `python3 scripts/check.py`，检查必要元信息、Markdown 链接、代码块闭合与异常控制字符。
5. 根据变更选择 [行为验证场景](tests/evaluation.md)，记录观察结果；基础文档检查不代表 LLM 行为已经验证。
6. 使用 Git commit 记录改动及理由。稳定版本再使用 tag，不把初次迁移视为已验证的稳定发布。

`check.py` 是针对本仓库格式的轻量检查，不是通用 YAML 解析器、完整 Markdown 校验器或客户端兼容性测试。

## 仓库范围与许可

初始迁移按私有仓库管理，保留现有 Skill 内容，不附带自动更新器、发布平台或运行时框架。

尚未选择开源许可证；公开发布或授权再分发前，应先由维护者明确许可范围，再添加对应 `LICENSE`。
