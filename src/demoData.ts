import {
  BookOpen,
  Briefcase,
  type LucideIcon,
  Image as ImageIcon,
  MessageCircle,
} from 'lucide-react';

export type NavKey = 'overview' | 'service' | 'studio' | 'assets';

export type IssueStat = {
  id: string;
  question: string;
  volume: string;
  answer: string;
  topProduct: string;
  resolved: number;
  satisfied: number;
  transfer: number;
  complaint: number;
  suggestionTitle: string;
  suggestionDirection: string;
};

export const topMetrics = [
  { label: '近 72 小时收到消息', value: '1,286', delta: '+18%', tone: 'blue' },
  { label: 'AI 独立解决率', value: '71%', delta: '+12%', tone: 'green' },
  { label: '预计节省人工成本', value: '¥18,640', delta: '3 天', tone: 'amber' },
  { label: '平均首响时间', value: '8 秒', delta: '人工 3.8 分钟', tone: 'rose' },
];

export const coreHighlights = [
  { label: '咨询最多的问题', value: '“多久发货，能不能今天出库？”', note: '3 天内 268 次，占总咨询 20.8%' },
  { label: '咨询最多的产品', value: '轻盈羽绒马甲', note: '共 312 次咨询，转化率 19.6%' },
  { label: '咨询最少的产品', value: '商务羊毛大衣', note: '仅 24 次咨询，需优化展示与入口' },
  { label: '投诉最高风险点', value: '尺码推荐不够具体', note: '触发投诉 11 次，主要来自首次进店用户' },
];

export const issueStats: IssueStat[] = [
  {
    id: 'shipping',
    question: '发货时效与加急配送',
    volume: '268 次 / 3 天',
    answer: '现货订单今晚 18:00 前付款可当天出库，华东/华南多数城市次日达；加急订单可优先插单，客服会同步物流节点。',
    topProduct: '轻盈羽绒马甲',
    resolved: 78,
    satisfied: 86,
    transfer: 12,
    complaint: 2,
    suggestionTitle: '“今天能不能发” 话术',
    suggestionDirection: '把模糊的“尽快安排”改成具体出库截止时间、地区时效和加急说明，减少二次追问。',
  },
  {
    id: 'size',
    question: '尺码怎么选更合适',
    volume: '241 次 / 3 天',
    answer: '把客户身高、体重、平时尺码和穿着偏好输入后，AI 会调用尺码知识库与退换货记录，直接给出推荐码数和试穿建议。',
    topProduct: '轻盈羽绒马甲',
    resolved: 69,
    satisfied: 81,
    transfer: 19,
    complaint: 5,
    suggestionTitle: '“尺码推荐” 话术',
    suggestionDirection: '增加体型标签、场景穿法和“为什么推荐这个尺码”的解释，降低不信任感。',
  },
  {
    id: 'difference',
    question: '不同 SKU 的区别是什么',
    volume: '196 次 / 3 天',
    answer: 'AI 会把材质、版型、价格区间、适合人群和爆款评价整合成对比卡，一句话讲清差异，必要时自动推送商品对比图。',
    topProduct: '云感针织套装',
    resolved: 74,
    satisfied: 84,
    transfer: 14,
    complaint: 2,
    suggestionTitle: '“产品对比” 话术',
    suggestionDirection: '从“功能参数罗列”升级为“适合谁、解决什么场景”的推荐式表达，提升转化。',
  },
  {
    id: 'after-sale',
    question: '退换货和售后保障',
    volume: '142 次 / 3 天',
    answer: '订单签收后 7 天内支持无理由退换；质量问题 AI 会先引导上传图片并自动归类，复杂场景再转人工售后专员。',
    topProduct: '云感针织套装',
    resolved: 82,
    satisfied: 88,
    transfer: 9,
    complaint: 1,
    suggestionTitle: '“售后保障” 话术',
    suggestionDirection: '先给客户确定性，再说明流程；避免一开始就甩规则，先安抚情绪再讲步骤。',
  },
];

export const skuRows = [
  { sku: 'SKU-9812', name: '轻盈羽绒马甲', status: '已上传', style: '通勤、显瘦、轻暖', assets: '12 图 / 3 视频 / 98 条评价' },
  { sku: 'SKU-7640', name: '云感针织套装', status: '已上传', style: '松弛、质感、上镜', assets: '9 图 / 2 视频 / 67 条评价' },
  { sku: 'SKU-5521', name: '商务羊毛大衣', status: '待补充', style: '高客单、气场、礼赠', assets: '4 图 / 0 视频 / 11 条评价' },
];

export const stylePresets = [
  { label: '成交型', desc: '强调利益点、稀缺性和行动指令', active: true },
  { label: '老板人设型', desc: '像真人老板发朋友圈，可信度高', active: false },
  { label: '种草故事型', desc: '从场景切入，降低广告感', active: false },
];

export const imagePresets = ['高级杂志感', '生活日常感', '极简商品卡', '节日促销视觉'];

export const memoryCards = [
  { title: '话术资产库', value: '182 条', note: '记录高转化、高满意、低投诉的客服表达方式' },
  { title: '品牌内容记忆', value: '94 条', note: '沉淀老板常用口头禅、标题结构、成交节奏与禁用表达' },
  { title: 'SKU 认知卡', value: '63 个', note: '统一产品卖点、适用人群、对比竞品和避坑提醒' },
  { title: '风险规则', value: '26 条', note: '拦截夸大承诺、物流误导、价格失真和情绪化回复' },
];

export const aiSuggestions = [
  '自动识别“本来会转人工但其实可自动解决”的对话，持续扩大 AI 接管范围',
  '基于历史订单与聊天，提前预测高流失客户，主动发送挽回策略',
  '对每个 SKU 建立“最有效朋友圈打法”，自动建议配图、首句和评论区互动',
  '把优秀人工客服的处理过程拆成 SOP，让新客服和 AI 共享同一套最佳实践',
];

export const liveConversation = [
  { role: 'customer', text: '我 165 / 55kg，羽绒马甲选 M 还是 L？周二前能收到吗？' },
  { role: 'ai', text: '按您平时偏合身穿法，推荐 M。今天 18:00 前付款可当天出库，上海仓发出后大概率周二前可达。要不要我顺手把尺码表和真人试穿图发您？' },
  { role: 'system', text: '调用了尺码知识库、物流时效库、SKU 试穿记录和相似用户退换货数据。' },
];

export const toneClasses: Record<string, string> = {
  blue: 'from-sky-500/20 to-cyan-400/10 border-sky-400/20 text-sky-100',
  green: 'from-emerald-500/20 to-teal-400/10 border-emerald-400/20 text-emerald-100',
  amber: 'from-amber-500/20 to-orange-400/10 border-amber-300/20 text-amber-100',
  rose: 'from-rose-500/20 to-pink-400/10 border-rose-300/20 text-rose-100',
};

export const navItems: Array<{
  key: NavKey;
  label: string;
  icon: LucideIcon;
  desc: string;
}> = [
  { key: 'overview', label: '成交总览', icon: Briefcase, desc: 'ROI、亮点与价值主张' },
  { key: 'service', label: 'AI 客服', icon: MessageCircle, desc: '高频问题、话术优化、降本' },
  { key: 'studio', label: '内容工厂', icon: ImageIcon, desc: 'SKU、风格、朋友圈生成' },
  { key: 'assets', label: '资产沉淀', icon: BookOpen, desc: '知识库、品牌记忆、经验库' },
];
