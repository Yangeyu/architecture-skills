# Architecture Skills

面向工程设计、代码表达和架构评审的三个 Skill。同仓维护，按任务选择入口，参考资料按需读取。

## 选择入口

| 当前任务 | 使用 Skill | 交付重点 |
| --- | --- | --- |
| 需求或职责边界未明确，需要比较取舍 | [architecture-co-design](skills/architecture-co-design/SKILL.md) | 推荐分工、调用与组装样本及决策依据 |
| 已有目标，需要设计、实现或整理表达 | [structure-expression](skills/structure-expression/SKILL.md) | 职责清楚、调用方便的完整实现，以及实际验证 |
| 判断现有设计或变更是否值得调整 | [architecture-review](skills/architecture-review/SKILL.md) | 相关视角与覆盖范围、有证据的发现、变更归因和处置建议，默认只读 |

`structure-expression` 维护共同原则与表达偏好；共创形成方案，评估检验证据，实施落实到代码和调用方式。
组合使用时沿用已有调查与决策。配套 Skill 缺失时说明依据缺口，按明确要求和项目契约继续。

工具选型属于使用这些 Skill 的项目。参考案例中的第三方库、流程 API 和业务前提用于说明设计，
本仓库不提供执行框架，也不要求项目安装某个包。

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
scripts/check.py                 # 无第三方依赖的基础文档检查
tests/
├── evaluation.md                # 手动行为验证场景，不是自动通过的测试
├── architecture-review.md       # 评估分类、防误报与自主发现的验证场景
└── fixtures/report-preview/     # 无外部依赖的合成源码样本
    ├── contract.md
    ├── app.mjs
    ├── documents.mjs
    └── preview.mjs
```

## 安装到本地 skills 目录

推荐克隆仓库，再将需要的 Skill 目录分别链接到 `~/.agents/skills/`；共创和评审使用 structure-expression 提供共同原则，建议一并安装。仓库是唯一维护源，安装目录只负责加载。

```sh
gh repo clone Yangeyu/architecture-skills
cd architecture-skills
python3 scripts/check.py
```

以下命令适用于 macOS / Linux 的首次完整安装，要求三个目标名称尚未安装。

- 它会先检查冲突，不覆盖已有目录或链接。
- 已有安装只补充缺少的名称即可（修改下面两处循环的名称列表）；需要替换的安装应先备份到 `~/.agents/skills/` 之外，再执行。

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
- 评估示例：`/architecture-review 检查 commands 的职责分工、业务调用负担与新增成员的修改范围，只报告不修改。`
- 变更示例：`/architecture-review 评估当前未提交改动及必要调用方，区分新增风险、偏好偏离和原有问题。`
- 本机 Harness 使用 `SKILL.md` 的 `disable-model-invocation` 与 `user-invocable` 字段。
- `architecture-co-design/agents/openai.yaml` 提供该 Skill 的 Codex 调用策略；Harness 使用上述 frontmatter 字段，各客户端按自身规则加载。

### 更新与卸载

在仓库中执行：

```sh
git pull --ff-only
python3 scripts/check.py
```

链接安装会指向更新后的仓库文件；运行中的客户端仍可能缓存内容，需要重新加载。仓库有未提交修改时，先检查并处理这些修改，不使用强制重置覆盖它们。

不要移动或删除仓库后继续保留旧链接。卸载时先确认目标确实是本仓库的符号链接，再用 `unlink` 移除链接；不要递归删除仓库源文件。需要回退时，恢复安装前保留的备份。

## 维护与验证

维护目标是让信息更聚焦、指导更准确，保留有效偏好与契约。

- 主文件承载目标、方法和必要约束，参考案例展示前提、写法与取舍。
- 按内容关系组织：独立要求分点，顺序操作编号，对照关系用表格；场景与因果解释保留连贯段落，案例前提就近说明。
- 依据实际行为删除干扰、合并重复和修正歧义；原则变更说明理由并同步引用者。
- 项目特有选择留在项目，多步骤工作保留 TODO 跟踪。

在仓库中运行：

```sh
python3 scripts/check.py
git diff --check
```

- `check.py` 无第三方依赖，检查本仓库约定的元信息、本地链接、代码块和异常控制字符；它不是通用 YAML 校验器、客户端兼容测试或模型行为验证。
- 按修改影响选取 [行为验证场景](tests/evaluation.md)，独立试用并比较调整前后的判断、遗漏和无效步骤；记录范围与限制，篇幅变化仅作辅助信息。
- 用 Git commit 保存可 review 的版本；发布或推送按明确授权进行。

## 许可

尚未选择开源许可证；公开发布或授权再分发前，由维护者明确许可范围并添加对应 `LICENSE`。
