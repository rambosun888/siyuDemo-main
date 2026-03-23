import React from 'react';
import {
  ArrowRight,
  BadgeDollarSign,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  CheckCircle,
  ChevronRight,
  Heart,
  MessageCircle,
  Sparkles,
  TrendingUp,
  Upload,
  Wand2,
  Zap,
  Shield,
} from 'lucide-react';
import {
  aiSuggestions,
  coreHighlights,
  imagePresets,
  issueStats,
  liveConversation,
  memoryCards,
  skuRows,
  stylePresets,
  toneClasses,
  topMetrics,
  type IssueStat,
  type NavKey,
} from './demoData';

export function AppShellCard({
  title,
  subtitle,
  right,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[28px] border border-white/10 bg-white/6 p-6 shadow-[0_20px_60px_rgba(7,15,40,0.25)] backdrop-blur ${className}`}>
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          {subtitle ? <p className="mt-1 text-sm text-slate-300">{subtitle}</p> : null}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-slate-300">{label}</span>
        <span className="font-semibold text-white">{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-white/8">
        <div className={`h-2 rounded-full ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function OverviewPage({ onJump }: { onJump: (key: NavKey) => void }) {
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[36px] border border-cyan-300/20 bg-[radial-gradient(circle_at_top_left,_rgba(56,189,248,0.22),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(251,191,36,0.18),_transparent_24%),linear-gradient(135deg,_rgba(11,18,39,0.98),_rgba(18,31,62,0.94))] p-8 shadow-[0_32px_80px_rgba(4,10,30,0.45)]">
        <div className="relative grid gap-8 xl:grid-cols-[1.4fr_0.9fr]">
          <div>
            <div className="inline-flex items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-medium tracking-[0.24em] text-cyan-100 uppercase">
              AI 客服 + AI 朋友圈经营系统
            </div>
            <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight text-white md:text-5xl">
              这不是一个聊天机器人 Demo，而是一套能直接替老板降本、沉淀经验、持续放大的经营系统。
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-slate-300">
              短期把发货、尺码、售后、产品对比这些重复咨询交给 AI，先把人工客服成本打下来；长期把优秀客服的话术、SKU 认知、朋友圈打法和经营经验沉淀成组织资产，让 AI 越用越接近金牌销冠。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="inline-flex items-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-50" onClick={() => onJump('service')}>
                看 AI 客服如何降本
                <ArrowRight className="ml-2 h-4 w-4" />
              </button>
              <button className="inline-flex items-center rounded-full border border-white/15 bg-white/6 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10" onClick={() => onJump('studio')}>
                看朋友圈内容工厂
              </button>
            </div>
          </div>
          <div className="grid gap-4 rounded-[28px] border border-white/10 bg-black/20 p-5 backdrop-blur">
            <div className="rounded-2xl border border-white/8 bg-white/6 p-4">
              <div className="text-sm text-slate-400">3 天内 AI 已拦截重复咨询</div>
              <div className="mt-2 flex items-end justify-between">
                <div className="text-3xl font-semibold text-white">913 条</div>
                <div className="text-sm text-emerald-300">相当于 2.4 名客服工作量</div>
              </div>
            </div>
            <div className="rounded-2xl border border-white/8 bg-white/6 p-4">
              <div className="text-sm text-slate-400">可直接给甲方讲的价值主张</div>
              <div className="mt-3 space-y-2 text-sm text-slate-200">
                <div>1. 7x24 秒回，不靠人工熬班</div>
                <div>2. 每次对话都会反哺知识库，不再“人走经验丢”</div>
                <div>3. 同时打通客服、内容、SKU 和记忆资产</div>
              </div>
            </div>
            <div className="rounded-2xl border border-amber-300/10 bg-amber-200/8 p-4 text-sm text-amber-50">
              适合这次 demo 的成交策略：先卖“3 个月回本”，再卖“知识资产复利”。
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {topMetrics.map((item) => (
          <div key={item.label} className={`rounded-[28px] border bg-gradient-to-br p-5 shadow-[0_18px_50px_rgba(6,12,33,0.25)] ${toneClasses[item.tone]}`}>
            <div className="text-sm text-slate-300">{item.label}</div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <div className="text-3xl font-semibold text-white">{item.value}</div>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-slate-100">{item.delta}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <AppShellCard title="三天经营摘要" subtitle="咨询结构、产品热度、风险点和立刻可优化的机会。" right={<BarChart3 className="h-5 w-5 text-cyan-200" />}>
          <div className="grid gap-4 md:grid-cols-2">
            {coreHighlights.map((item) => (
              <div key={item.label} className="rounded-3xl border border-white/8 bg-slate-950/30 p-5">
                <div className="text-sm text-slate-400">{item.label}</div>
                <div className="mt-3 text-xl font-semibold text-white">{item.value}</div>
                <div className="mt-2 text-sm leading-7 text-slate-300">{item.note}</div>
              </div>
            ))}
          </div>
        </AppShellCard>

        <AppShellCard title="为什么 AI 值这个价" subtitle="专门服务成交，不讲技术堆栈，只讲老板在意的结果。" right={<BadgeDollarSign className="h-5 w-5 text-amber-200" />}>
          <div className="space-y-4">
            <div className="rounded-3xl border border-emerald-300/12 bg-emerald-400/6 p-5">
              <div className="text-sm text-emerald-200">短期</div>
              <div className="mt-2 text-lg font-semibold text-white">减少重复问答，先砍掉低价值人工成本</div>
            </div>
            <div className="rounded-3xl border border-cyan-300/12 bg-cyan-400/6 p-5">
              <div className="text-sm text-cyan-200">长期</div>
              <div className="mt-2 text-lg font-semibold text-white">把金牌客服经验沉淀成组织资产，而不是个人能力</div>
            </div>
            <button className="inline-flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-white transition hover:bg-white/8" onClick={() => onJump('assets')}>
              查看“越用越强”的组织资产层
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </AppShellCard>
      </div>
    </div>
  );
}

export function ServicePage({
  activeIssueId,
  onIssueChange,
}: {
  activeIssueId: string;
  onIssueChange: (id: string) => void;
}) {
  const activeIssue: IssueStat = issueStats.find((issue) => issue.id === activeIssueId) ?? issueStats[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <AppShellCard title="AI 客服经营驾驶舱" subtitle="展示高频问题、解决效果、满意度、转人工和投诉率。" right={<MessageCircle className="h-5 w-5 text-cyan-200" />}>
          <div className="space-y-3">
            {issueStats.map((issue) => (
              <button
                key={issue.id}
                className={`w-full rounded-3xl border p-4 text-left transition ${
                  issue.id === activeIssue.id ? 'border-cyan-300/30 bg-cyan-300/10' : 'border-white/8 bg-slate-950/24 hover:bg-white/6'
                }`}
                onClick={() => onIssueChange(issue.id)}
              >
                <div className="text-base font-semibold text-white">{issue.question}</div>
                <div className="mt-1 text-sm text-slate-300">{issue.volume}</div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-300">
                  <span className="rounded-full bg-white/6 px-2.5 py-1">主咨询产品：{issue.topProduct}</span>
                  <span className="rounded-full bg-white/6 px-2.5 py-1">满意度：{issue.satisfied}%</span>
                  <span className="rounded-full bg-white/6 px-2.5 py-1">转人工：{issue.transfer}%</span>
                </div>
              </button>
            ))}
          </div>
        </AppShellCard>

        <AppShellCard title={activeIssue.question} subtitle="回答是什么、多少解决、多少满意、多少转人工、多少投诉，以及如何优化。" right={<Brain className="h-5 w-5 text-cyan-200" />}>
          <div className="grid gap-5">
            <div className="rounded-3xl border border-white/8 bg-slate-950/28 p-5">
              <div className="text-sm text-slate-400">当前标准回答</div>
              <div className="mt-3 text-base leading-8 text-white">{activeIssue.answer}</div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-3xl border border-white/8 bg-slate-950/28 p-5">
                <div className="mb-4 text-sm text-slate-400">效果数据</div>
                <div className="space-y-4">
                  <StatBar label="解决了问题" value={activeIssue.resolved} color="bg-emerald-400" />
                  <StatBar label="客户表示满意" value={activeIssue.satisfied} color="bg-cyan-400" />
                  <StatBar label="客户申请转人工" value={activeIssue.transfer} color="bg-amber-400" />
                  <StatBar label="客户投诉了" value={activeIssue.complaint} color="bg-rose-400" />
                </div>
              </div>
              <div className="rounded-3xl border border-amber-300/12 bg-amber-200/6 p-5">
                <div className="text-sm text-amber-100">建议优化的话术</div>
                <div className="mt-2 text-xl font-semibold text-white">{activeIssue.suggestionTitle}</div>
                <div className="mt-3 text-sm leading-7 text-slate-200">{activeIssue.suggestionDirection}</div>
              </div>
            </div>
          </div>
        </AppShellCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <AppShellCard title="现场对话演示" subtitle="AI 不只会回答，还会调动 SKU、尺码、物流和历史订单知识。" right={<Bot className="h-5 w-5 text-emerald-200" />}>
          <div className="space-y-4">
            {liveConversation.map((item) => (
              <div
                key={item.text}
                className={`max-w-3xl rounded-3xl p-4 text-sm leading-7 ${
                  item.role === 'customer'
                    ? 'ml-auto border border-cyan-300/16 bg-cyan-300/10 text-cyan-50'
                    : item.role === 'ai'
                      ? 'border border-emerald-300/16 bg-emerald-300/10 text-emerald-50'
                      : 'border border-white/8 bg-slate-950/28 text-slate-300'
                }`}
              >
                {item.text}
              </div>
            ))}
          </div>
        </AppShellCard>

        <AppShellCard title="AI 的能力，不止自动回复" subtitle="把“还能加什么”直接提前想出来，放进 demo。" right={<Zap className="h-5 w-5 text-amber-200" />}>
          <div className="grid gap-3">
            {[
              '识别客户情绪，投诉苗头优先转给资深人工',
              '根据 SKU 和地区库存，动态调整推荐顺序',
              '把优秀人工客服的回复拆成可复用策略卡',
              '自动统计哪个问题最烧人工，优先做自动化',
            ].map((item) => (
              <div key={item} className="rounded-2xl border border-white/8 bg-slate-950/24 px-4 py-3 text-sm text-slate-200">
                {item}
              </div>
            ))}
          </div>
        </AppShellCard>
      </div>
    </div>
  );
}

export function StudioPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[0.88fr_1.12fr]">
        <AppShellCard title="朋友圈内容工厂" subtitle="先上传素材与 SKU，再让 AI 学会品牌，再批量生成可发布内容。" right={<Sparkles className="h-5 w-5 text-pink-200" />}>
          <div className="grid gap-4">
            <div className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-400">SKU 上传</div>
                  <div className="mt-1 text-lg font-semibold text-white">把商品图、卖点、评价、禁忌词一次喂给 AI</div>
                </div>
                <button className="inline-flex items-center rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-2 text-xs font-semibold text-cyan-100">
                  <Upload className="mr-2 h-4 w-4" />
                  上传 SKU 素材包
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {skuRows.map((row) => (
                  <div key={row.sku} className="rounded-2xl border border-white/8 bg-white/5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm text-slate-400">{row.sku}</div>
                        <div className="text-base font-semibold text-white">{row.name}</div>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${row.status === '已上传' ? 'bg-emerald-300/12 text-emerald-200' : 'bg-amber-300/12 text-amber-100'}`}>{row.status}</span>
                    </div>
                    <div className="mt-2 text-sm text-slate-300">定位关键词：{row.style}</div>
                    <div className="mt-1 text-sm text-slate-400">{row.assets}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
              <div className="text-sm text-slate-400">历史朋友圈数据分析</div>
              <div className="mt-3 grid gap-3 md:grid-cols-3">
                {[
                  ['最佳发布时间', '20:15 - 21:00', '互动率比全天平均高 34%'],
                  ['最强开头结构', '先场景，再利益点', '比直接卖货文案多 1.8 倍评论'],
                  ['最弱内容类型', '纯参数海报', '浏览有但私聊少，建议改为对比卡'],
                ].map(([title, value, note]) => (
                  <div key={title} className="rounded-2xl border border-white/8 bg-white/5 p-4">
                    <div className="text-sm text-slate-400">{title}</div>
                    <div className="mt-2 text-xl font-semibold text-white">{value}</div>
                    <div className="mt-1 text-xs text-slate-300">{note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </AppShellCard>

        <AppShellCard title="可定制生成台" subtitle="文案风格、图片风格、品牌记忆、历史效果要放到同一个工作流里。" right={<Wand2 className="h-5 w-5 text-cyan-200" />}>
          <div className="grid gap-5">
            <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
              <div className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
                <div className="text-sm text-slate-400">文案风格选择</div>
                <div className="mt-3 space-y-3">
                  {stylePresets.map((item) => (
                    <div key={item.label} className={`rounded-2xl border p-4 ${item.active ? 'border-cyan-300/30 bg-cyan-300/10' : 'border-white/8 bg-white/5'}`}>
                      <div className="text-base font-semibold text-white">{item.label}</div>
                      <div className="mt-1 text-sm text-slate-300">{item.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
                <div className="text-sm text-slate-400">图片风格选择</div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {imagePresets.map((item, index) => (
                    <div key={item} className="overflow-hidden rounded-2xl border border-white/8 bg-white/5">
                      <div className={`h-28 bg-gradient-to-br ${index === 0 ? 'from-zinc-200/30 via-slate-300/5 to-cyan-300/20' : index === 1 ? 'from-amber-100/20 via-rose-200/10 to-sky-200/20' : index === 2 ? 'from-slate-200/20 via-slate-300/5 to-slate-100/20' : 'from-rose-300/20 via-amber-300/10 to-orange-300/25'}`} />
                      <div className="p-4">
                        <div className="text-sm font-semibold text-white">{item}</div>
                        <div className="mt-1 text-xs text-slate-300">可与不同活动主题联动切换</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.08fr_0.92fr]">
              <div className="rounded-3xl border border-white/8 bg-[#f9fafb] p-6 text-slate-900">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm text-slate-500">生成预览</div>
                    <div className="mt-1 text-lg font-semibold">朋友圈文案 V7 · 成交型</div>
                  </div>
                  <span className="rounded-full bg-slate-900 px-2.5 py-1 text-xs text-white">已对齐品牌记忆</span>
                </div>
                <div className="mt-5 rounded-3xl bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.08)]">
                  <div className="font-semibold">晏老师精选</div>
                  <div className="mt-4 space-y-3 text-[15px] leading-8 text-slate-700">
                    <p>今天门店里被问爆的一件，是这件「轻盈羽绒马甲」。</p>
                    <p>轻、暖、不臃肿，通勤穿不压个子，叠搭大衣也很干净。</p>
                    <p>165/55kg 的客人我今天已经连续推荐 3 个都是 M，反馈都很好。</p>
                    <p>想看真人试穿图的，评论区回我“马甲”，我把对比图发你。</p>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="rounded-3xl border border-emerald-300/12 bg-emerald-300/8 p-5">
                  <div className="text-sm text-emerald-100">沉淀下来的经验</div>
                  <div className="mt-2 text-lg font-semibold text-white">“老板真人推荐 + 场景化首句” 是当前最稳的高转化模板</div>
                </div>
                <div className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
                  <div className="text-sm text-slate-400">还可以继续加什么</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-200">
                    <div>1. 自动给不同圈层客户生成不同版本文案</div>
                    <div>2. 联动节日活动和库存状态，自动生成营销节奏表</div>
                    <div>3. 对历史爆款文案做拆解，提炼可复用标题公式</div>
                    <div>4. 根据评论内容自动生成跟进私聊话术</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </AppShellCard>
      </div>
    </div>
  );
}

export function AssetsPage() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {memoryCards.map((item) => (
          <div key={item.title} className="rounded-[28px] border border-white/10 bg-white/6 p-5 shadow-[0_16px_50px_rgba(8,14,30,0.22)]">
            <div className="text-sm text-slate-400">{item.title}</div>
            <div className="mt-3 text-3xl font-semibold text-white">{item.value}</div>
            <div className="mt-2 text-sm leading-7 text-slate-300">{item.note}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <AppShellCard title="组织资产层" subtitle="甲方真正买单的，不只是“今天省几个人”，而是“以后越来越离不开你”。" right={<BookOpen className="h-5 w-5 text-cyan-200" />}>
          <div className="space-y-4">
            {[
              ['客服知识库', '把 FAQ、规则、订单逻辑、物流、售后政策结构化，确保回复稳定。'],
              ['优秀话术库', '自动识别满意度高、投诉低、转化强的回复方式，持续扩展最佳实践。'],
              ['品牌记忆库', '记住老板风格、品牌禁忌、常用说法和客群偏好，保证内容越来越像本人。'],
              ['经营复盘库', '知道什么问题最烧人工、什么 SKU 最易成交、什么朋友圈风格最赚钱。'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
                <div className="text-lg font-semibold text-white">{title}</div>
                <div className="mt-2 text-sm leading-7 text-slate-300">{desc}</div>
              </div>
            ))}
          </div>
        </AppShellCard>

        <AppShellCard title="建议新增能力" subtitle="告诉甲方，这套系统不仅能做现在的事，还能自然扩展。" right={<TrendingUp className="h-5 w-5 text-emerald-200" />}>
          <div className="grid gap-3">
            {aiSuggestions.map((item) => (
              <div key={item} className="rounded-2xl border border-white/8 bg-white/5 px-4 py-4 text-sm leading-7 text-slate-200">
                {item}
              </div>
            ))}
          </div>
        </AppShellCard>
      </div>

      <AppShellCard title="为什么它最终可能超越人类平均客服" subtitle="因为 AI 不会忘、不怕累、不受情绪波动影响，还能把每一次对话都拿来训练自己。" right={<Shield className="h-5 w-5 text-amber-200" />}>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['稳定性', '24 小时统一标准', '不会因为换班、疲劳、情绪导致回复质量波动。'],
            ['学习速度', '每条对话都会沉淀', '优秀回答、失败回答、投诉案例都可回流成新规则和新模板。'],
            ['复利价值', '越用越懂品牌与客户', '不是一次性工具，而是不断积累的经营操作系统。'],
          ].map(([title, value, desc]) => (
            <div key={title} className="rounded-3xl border border-white/8 bg-slate-950/24 p-5">
              <div className="text-sm text-slate-400">{title}</div>
              <div className="mt-3 text-xl font-semibold text-white">{value}</div>
              <div className="mt-2 text-sm leading-7 text-slate-300">{desc}</div>
            </div>
          ))}
        </div>
      </AppShellCard>
    </div>
  );
}
