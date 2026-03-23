/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import { 
  MessageCircle, Users, Briefcase, User, Search,
  PieChart, FileText, Image as ImageIcon, Calendar, Tag, Heart, 
  Activity, CheckCircle, Clock, Send, ChevronLeft, BookOpen,
  Settings, Menu, Plus, MoreHorizontal, Upload, Wand2, Bot, Filter,
  Bell, CircleHelp, LayoutGrid, Home, ChevronDown
} from 'lucide-react';
import fashionModel from './assets/photos/fashion-model.jpg';
import clothingFlatlay from './assets/photos/clothing-flatlay.jpg';
import campaignShot from './assets/photos/campaign-shot.jpg';
import brandEditorial from './assets/photos/brand-editorial.jpg';
import rackDisplay from './assets/photos/rack-display.jpg';
import campaignPortrait from './assets/photos/campaign-portrait.jpg';

// --- 微应用组件 ---

const baseSkuList = [
  {
    id: 'SKU-9812',
    name: '轻盈羽绒马甲',
    files: ['front.jpg', 'back.jpg', 'look-1.mp4'],
    insights: '咨询量最高，适合用真人推荐和尺码案例带动私聊。',
    previewSrc: fashionModel,
    uploadedImageBase64: '',
    uploadedImageMimeType: 'image/jpeg',
  },
  {
    id: 'SKU-7640',
    name: '云感针织套装',
    files: ['detail.jpg', 'fabric.jpg'],
    insights: '适合对比型内容，用场景穿搭和版型优势切入。',
    previewSrc: clothingFlatlay,
    uploadedImageBase64: '',
    uploadedImageMimeType: 'image/jpeg',
  },
];

const geminiApiKey = process.env.GEMINI_API_KEY;
const genAI = geminiApiKey ? new GoogleGenAI({ apiKey: geminiApiKey }) : null;

const fileToBase64Payload = (file: File) =>
  new Promise<{ base64: string; dataUrl: string; mimeType: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const [, base64 = ''] = result.split(',');
      resolve({
        base64,
        dataUrl: result,
        mimeType: file.type || 'image/jpeg',
      });
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsDataURL(file);
  });

const dataUrlToInlineData = (dataUrl: string) => {
  const match = dataUrl.match(/^data:(.+?);base64,(.+)$/);
  if (!match) return null;
  return {
    mimeType: match[1] || 'image/png',
    data: match[2] || '',
  };
};

const getSkuNameFromFiles = (files: File[]) => {
  const preferredFile = files.find((file) => file.type.startsWith('image/')) ?? files[0];
  const rawName = preferredFile?.name.replace(/\.[^.]+$/, '')?.trim();
  return rawName || `新商品 ${Date.now().toString().slice(-4)}`;
};

type MomentsHistoryRecord = {
  id: string;
  title: string;
  formula: string;
  copyStyle: string;
  imageStyle: string;
  copy: string;
  image: string | null;
  images?: string[];
  createdAt: string;
  baseInteraction: number;
  keywords: string;
};

type ProductCategory = 'bag' | 'apparel' | 'beauty' | 'food' | 'general';
type DetectedProductContext = {
  productName: string;
  category: ProductCategory;
  topic: string;
};

type GenerateContext = {
  sku: typeof baseSkuList[number];
  topic: string;
  formula: string;
  formulaInputs: {
    product: string;
    scene: string;
    pain: string;
    feature: string;
    proof: string;
    action: string;
    extra: string;
  };
};

const copyStyles = ['成交型文案', '真实主理人风格', '故事种草型'];
const imageStyles = ['生活日常感', '高级杂志感', '极简商品卡'];
const copyFormulaLibrary = [
  {
    structure: '节日习性+产品信息+生活场景',
    scene: '适合节点型内容，先讲节日氛围，再自然带产品。',
    example: '冬至北方吃饺子南方吃汤圆，今儿优鲜卖的最火的是思念虾饺皇水饺和大黄米黑芝麻汤圆。',
  },
  {
    structure: '食用场景+产品包装',
    scene: '适合礼盒、限定包装、颜值型商品。',
    example: '优鲜新上了一款红颜草莓，礼盒粉嫩嫩超级好看，还送贼可爱的贴纸。',
  },
  {
    structure: '产品使用信息+产品具体形容信息+食用场景',
    scene: '适合强调便捷使用方式和口感细节。',
    example: '仅需微波 6 分钟就能吃到西餐厅同款意面，酱香特别足。',
  },
  {
    structure: 'XXX推荐，一定要尝试+竞品/价格/相关场景对比+产品信息+食用场景及方法推荐',
    scene: '适合强推荐、对比型成交内容。',
    example: '采购同学力荐的眼肉牛排，完全可以媲美西餐厅 400 多块钱那道炙烤雪花。',
  },
  {
    structure: '食用场景+产品具体形容信息+推荐理由',
    scene: '适合氛围感种草和悦己型内容。',
    example: '圣诞节和周六撞了个满怀，安排了一个圣诞风的下午茶，口感甜润地道入口即化。',
  },
  {
    structure: '产品具体形容信息+食用方法推荐',
    scene: '适合口感型产品或需要带一嘴使用建议的内容。',
    example: '一口爆浆的进口蓝莓，偏爱酸甜口感的真的会很爱，搭配酸奶更绝。',
  },
  {
    structure: '产品特点（时间/产地/加工手段等）+产品具体形容信息+食用方法',
    scene: '适合有产地、工艺、年份故事的商品。',
    example: '第四年做富平柿饼了，外皮带嚼劲，内里流心，往里塞点冰淇淋是绝妙吃法。',
  },
  {
    structure: '速来，XX活动进行中+活动福利介绍+结合热点祝福',
    scene: '适合活动通知、限时权益、节日福利。',
    example: '速来，圣诞节会员活动进行中，完成任务即可免费领取精美圣诞树。',
  },
  {
    structure: '产品特点（时间/产地/加工手段等）+食用方法',
    scene: '适合强调原料来源和简单使用方式。',
    example: '这条黄花鱼来自福建宁德，收到后干干净净直接下锅不用再处理。',
  },
  {
    structure: '提问 + 分析 + 解决',
    scene: '适合把高频咨询问题写成内容，引发互动后再承接。',
    example: '宝宝总是挑食、便秘，是不是肠胃出了问题？其实很多宝妈忽略了肠道菌群平衡。',
  },
  {
    structure: '行业揭秘+打破认知+建立权威',
    scene: '适合做知识类栏目或来辟谣型内容。',
    example: '你敷的蚕丝面膜，真的是蚕丝吗？其实市面上大部分是化纤材质。',
  },
  {
    structure: '热门话题借势+产品痛点输出',
    scene: '适合追热点并快速挂到产品痛点。',
    example: '最近年轻人视力下降上热搜了，真的太真实了。',
  },
  {
    structure: '反常识引发好奇+提出产品强化记忆',
    scene: '适合开头抓眼球，强化记忆点。',
    example: '睡得越久，越累？其实不是睡不够，是睡得不深。',
  },
  {
    structure: '痛点场景（P+A+S）',
    scene: '适合典型痛点转解决方案。',
    example: '孩子睡觉总打喷嚏，后来才知道是螨虫在作怪。',
  },
  {
    structure: '痛点场景+产品真实代入+体验分享',
    scene: '适合家用好物、真实体验型种草。',
    example: '周末宅家，不想开火又想吃得香？我用空气炸锅做了鸡翅、薯条、蛋挞。',
  },
  {
    structure: '场景共鸣+激发需求',
    scene: '适合弱销售表达，更适合长期种草。',
    example: '早上出门急，水杯忘带了，结果一天没喝水。',
  },
  {
    structure: '产品介绍 + 对比法',
    scene: '适合拉开竞品差异和价格锚点，提升转化。',
    example: '普通学习桌：板材刺鼻、高度固定、桌面乱。我们家的学习桌：环保无异味、可升降、分区收纳。',
  },
  {
    structure: '信任状+用户好评',
    scene: '适合临门一脚，增强真实感和可信度。',
    example: '有客户说：贴了三天，膝盖真的不疼了，推荐给邻居了。',
  },
] as const;

const buildFormulaCopy = (
  structure: string,
  inputs: {
    product: string;
    scene: string;
    pain: string;
    feature: string;
    proof: string;
    action: string;
    extra: string;
  }
) => {
  const product = inputs.product || '这款产品';
  const scene = inputs.scene || '日常使用场景';
  const pain = inputs.pain || '用户常见痛点';
  const feature = inputs.feature || '核心卖点和具体感受';
  const proof = inputs.proof || '可以补充对比、产地、权威信息或用户反馈';
  const action = inputs.action || '评论区留言，我把详细信息发你';
  const extra = inputs.extra || '补充一句更具体的使用方式、活动信息或真实体验';

  switch (structure) {
    case '节日习性+产品信息+生活场景':
      return `最近正好是${scene}的时候，很多人都会开始准备${product}这一类东西。${product}这次最打动我的地方是${feature}。${extra}如果你也想趁这个节点安排上，${action}。`;
    case '食用场景+产品包装':
      return `我最近在${scene}的时候用了${product}，第一眼就被它的包装打动了。${feature}，拿在手里就很有分享欲。${extra}${action}。`;
    case '产品使用信息+产品具体形容信息+食用场景':
      return `${product}最让我上头的一点，是${feature}。在${scene}里用起来特别顺手，完全不会有“麻烦”感。${extra}${action}。`;
    case 'XXX推荐，一定要尝试+竞品/价格/相关场景对比+产品信息+食用场景及方法推荐':
      return `${proof}推荐的${product}我真的想再分享一次。跟市面上常见选择相比，它最大的差别就是${feature}。尤其放在${scene}里，优势会更明显。${extra}${action}。`;
    case '食用场景+产品具体形容信息+推荐理由':
      return `这两天在${scene}的时候，我又把${product}翻出来了。${feature}，所以我会愿意反复推荐。${extra}${action}。`;
    case '产品具体形容信息+食用方法推荐':
      return `${product}最直观的感受就是${feature}。如果你也准备入手，我更推荐你在${scene}里这样用：${extra}${action}。`;
    case '产品特点（时间/产地/加工手段等）+产品具体形容信息+食用方法':
      return `${product}这次让我记住，不只是因为${feature}，还因为${proof}。放到${scene}里真的很合适。我的建议用法是：${extra}${action}。`;
    case '速来，XX活动进行中+活动福利介绍+结合热点祝福':
      return `速来，${scene}活动进行中。现在参与就能拿到${feature}这类福利。${extra}也顺便祝大家${proof}，${action}。`;
    case '产品特点（时间/产地/加工手段等）+食用方法':
      return `${product}跟普通同类相比，一个很大的不同是${proof}。所以它在${scene}里用起来会更顺。${extra}${action}。`;
    case '提问 + 分析 + 解决':
      return `${pain}？很多人第一反应都会误判。其实问题核心往往在于${proof}。所以我更建议直接看${product}这类解决方案，它能做到${feature}。${action}。`;
    case '行业揭秘+打破认知+建立权威':
      return `很多人以为${pain}就是事实，但其实并不是。真正关键的是${proof}。${product}这次能打动我，就是因为它在${feature}这件事上做得更扎实。${action}。`;
    case '热门话题借势+产品痛点输出':
      return `最近关于${scene}的话题真的很热，这也刚好说中了很多人的痛点：${pain}。所以我最近一直在看${product}，因为它能解决${feature}。${extra}${action}。`;
    case '反常识引发好奇+提出产品强化记忆':
      return `${pain}，真的是这样吗？很多时候问题并不在表面，而是在${proof}。所以我最近反而更记住了${product}，因为它把${feature}这件事做得特别直接。${action}。`;
    case '痛点场景（P+A+S）':
      return `如果你也遇到过${pain}，大概率会明白这种崩溃感。后来我发现关键不是硬扛，而是换成${product}这种更合适的方案。它最有用的一点就是${feature}。${action}。`;
    case '痛点场景+产品真实代入+体验分享':
      return `${scene}的时候最怕的就是${pain}。后来我自己真的开始用${product}，感受比我预想得更直接：${feature}。${extra}${action}。`;
    case '场景共鸣+激发需求':
      return `${scene}这种时刻，真的特别容易让人意识到${pain}。所以我后来就把${product}留在手边了，因为它能带来${feature}。${action}。`;
    case '产品介绍 + 对比法':
      return `普通同类产品常见的问题是${pain}。但${product}不一样，它更强调${feature}。再加上${proof}，放在现在这个阶段会更值得考虑。${action}。`;
    case '信任状+用户好评':
      return `最近看到一句反馈特别打动我：${proof}。这也是为什么我会继续推荐${product}，因为它在${feature}这件事上真的能被感知到。${extra}${action}。`;
    default:
      return `${scene}的时候，我会想到${product}。因为它最大的优势就是${feature}。${proof}。${extra}${action}。`;
  }
};

const inferProductCategory = (product: string): ProductCategory => {
  const normalized = product.toLowerCase();
  if (/(包|皮包|托特|腋下包|单肩包|斜挎|水桶包|包包|tote|bag)/.test(normalized)) return 'bag';
  if (/(羽绒|马甲|大衣|针织|外套|西装|半裙|裤|衬衫|连衣裙|服|穿搭)/.test(normalized)) return 'apparel';
  if (/(面膜|精华|乳|霜|防晒|护肤|洗面奶|口红|粉底|化妆)/.test(normalized)) return 'beauty';
  if (/(草莓|牛排|饺子|鱼|零食|咖啡|蛋糕|水果|饮品|食品|茶|面|饼|汤圆)/.test(normalized)) return 'food';
  return 'general';
};

const buildTopicSuggestion = (product: string, category: ProductCategory) => {
  switch (category) {
    case 'bag':
      return `${product}上新，适合通勤和周末出门`;
    case 'apparel':
      return `${product}上新，换季更好穿`;
    case 'beauty':
      return `${product}上新，最近状态更稳了`;
    case 'food':
      return `${product}上新，最近很适合囤`;
    default:
      return `${product}上新`;
  }
};

const getRecommendedFormula = (category: ProductCategory) => {
  switch (category) {
    case 'bag':
      return '产品介绍 + 对比法';
    case 'apparel':
      return '痛点场景+产品真实代入+体验分享';
    case 'beauty':
      return '信任状+用户好评';
    case 'food':
      return '食用场景+产品包装';
    default:
      return '场景共鸣+激发需求';
  }
};

const getFormulaHint = (category: ProductCategory, structure: string) => {
  const recommended = getRecommendedFormula(category);
  if (structure === recommended) return '';
  switch (category) {
    case 'bag':
      return `当前更适合 ${recommended}，更容易把容量、包型和实背感写清楚。`;
    case 'apparel':
      return `当前更适合 ${recommended}，更容易把上身感受和穿搭场景写顺。`;
    case 'beauty':
      return `当前更适合 ${recommended}，更适合用反馈和信任感承接。`;
    case 'food':
      return `当前更适合 ${recommended}，和食品场景、包装展示更贴合。`;
    default:
      return `当前也可以试试 ${recommended}。`;
  }
};

const getFormulaCategoryLabel = (structure: string) => {
  if ([
    '产品使用信息+产品具体形容信息+食用场景',
    '产品特点（时间/产地/加工手段等）+产品具体形容信息+食用方法',
    '产品特点（时间/产地/加工手段等）+食用方法',
    '产品介绍 + 对比法',
  ].includes(structure)) return '通用介绍型';
  if ([
    '节日习性+产品信息+生活场景',
    '食用场景+产品包装',
    '食用场景+产品具体形容信息+推荐理由',
    '场景共鸣+激发需求',
    '痛点场景+产品真实代入+体验分享',
  ].includes(structure)) return '场景种草型';
  if ([
    '痛点场景（P+A+S）',
    '提问 + 分析 + 解决',
  ].includes(structure)) return '需求激发型';
  if ([
    '产品具体形容信息+食用方法推荐',
    'XXX推荐，一定要尝试+竞品/价格/相关场景对比+产品信息+食用场景及方法推荐',
  ].includes(structure)) return '方法推荐型';
  if ([
    '信任状+用户好评',
  ].includes(structure)) return '转化成交型';
  if ([
    '速来，XX活动进行中+活动福利介绍+结合热点祝福',
    '热门话题借势+产品痛点输出',
  ].includes(structure)) return '热点借势型';
  return '认知教育型';
};

const parseJsonFromText = (text: string) => {
  const fencedMatch = text.match(/```json\s*([\s\S]*?)```/i);
  if (fencedMatch?.[1]) return fencedMatch[1].trim();
  const objectMatch = text.match(/\{[\s\S]*\}/);
  return objectMatch?.[0] ?? text;
};

const limitCopyLength = (text: string, maxLength = 300) => {
  const normalized = text.replace(/\s+\n/g, '\n').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, Math.max(0, maxLength - 1)).trim()}…`;
};

const getFormulaSeed = (structure: string, product: string) => {
  const category = inferProductCategory(product);

  if (category === 'bag') {
    switch (structure) {
      case '提问 + 分析 + 解决':
        return {
          product,
          scene: '通勤和周末出门之间切换的这段时间',
          pain: '总觉得包要么好看但不实用，要么能装却显笨重',
          feature: '容量够、肩带顺、上身利落，日常通勤和周末出门都能直接用',
          proof: '最近几位客人最常提到的是：能装下日常随身物，还不会把整体穿搭压垮',
          extra: '这条会把上身比例和包内空间一起放出来',
          action: '评论区回我“包包”，我把细节图和容量图发你',
        };
      case '产品介绍 + 对比法':
        return {
          product,
          scene: '上班 / 见客户 / 周末出门',
          pain: '普通托特包容易塌，太硬的通勤包又不够日常',
          feature: '包型更挺但不死板，容量够用，搭大衣、针织、衬衫都顺',
          proof: '跟常见软塌包比更显利落，跟正式公文包比又更轻松日常',
          extra: '这次补了上身比例、手提和肩背两个视角',
          action: '想看实背图的直接私聊我',
        };
      default:
        return {
          product,
          scene: '通勤、见客户或者周末出门的时候',
          pain: '总想找一只既能装东西、又不会破坏整体穿搭的包',
          feature: '包型利落、容量在线，背上不会显累赘，搭日常穿搭也很顺',
          proof: '这两天试背反馈里，大家最常提到的是轻松好搭、容量够用、肩背不压身形',
          extra: '这条会把上身比例、细节和容量一起放出来',
          action: '评论区回我“包包”，我把细节图发你',
        };
    }
  }

  if (category === 'beauty') {
    return {
      product,
      scene: '换季维稳和日常护肤的时候',
      pain: '担心产品厚重、刺激，或者用了没什么感觉',
      feature: '质地舒服、使用门槛低，连续用几天就能明显感到状态更稳',
      proof: '最近复购反馈里，大家更常提到的是肤感轻、坚持用更安心',
      extra: '这条会把质地、使用顺序和肤感一起放出来',
      action: '评论区回我“护肤”，我把使用方法发你',
    };
  }

  if (category === 'food') {
    return {
      product,
      scene: '下班回家、周末宅家或者朋友来家的时候',
      pain: '想吃点好的，但又不想准备太久',
      feature: '准备方便、风味稳定，拿来做日常加餐或者分享都很合适',
      proof: '最近回购反馈里，大家最认可的是省事、稳定、容易出片',
      extra: '这条会把做法和摆盘一起放出来',
      action: '评论区回我“做法”，我把搭配方式发你',
    };
  }

  switch (structure) {
    case '提问 + 分析 + 解决':
      return {
        product,
        scene: '换季通勤这几天',
        pain: '早晚温差大，穿大衣嫌闷，穿针织又怕冷',
        feature: '轻、暖、不压个子，还能直接叠搭西装和大衣',
        proof: '最近 165-170cm 的客人反馈都说肩线顺，坐办公室也不会闷',
        extra: '今天这条会把试穿图和上身对比一起放出来',
        action: '评论区回我“通勤”，我把尺码建议和实拍发你',
      };
    case '产品介绍 + 对比法':
      return {
        product,
        scene: '通勤 / 出门见客户',
        pain: '普通羽绒容易显臃肿，针织外套又不够保暖',
        feature: '版型更利落，叠穿不鼓，办公室和通勤都能直接穿',
        proof: '跟传统厚羽绒比更轻，和普通马甲比保暖区间更稳定',
        extra: '这次还补了肩背视角和不同身高的上身图',
        action: '想看对比图的直接私聊我',
      };
    default:
      return {
        product,
        scene: '本周上新',
        pain: '不知道怎么穿才显利落又不单薄',
        feature: '轻、暖、上身顺，还能直接配通勤单品',
        proof: '最近试穿反馈里，大家最认可的是不压个子、活动也方便',
        extra: '这条会把真人上身和细节图一起放出来',
        action: '评论区回我“试穿”，我把细节图发你',
      };
  }
};
const issueOptions = [
  {
    title: '发货时效与加急配送',
    count: '268 次',
    product: '轻盈羽绒马甲',
    answer: '现货订单 18:00 前付款可当天出库，江浙沪多数城市次日达；如需加急，系统会自动同步优先仓和最新物流节点。',
    solved: '78%',
    happy: '86%',
    transfer: '12%',
    complaint: '2%',
    suggestion: '把模糊的“尽快安排”改为明确的出库截止时间、地区时效和加急说明。',
    customer: '今天下单能赶在周二前收到吗？我这边有点急。',
    ai: '可以，您今天 18:00 前付款我这边直接走优先仓，江浙沪多数城市次日达。我也会把物流节点同步给您。',
  },
  {
    title: '尺码怎么选更合适',
    count: '241 次',
    product: '轻盈羽绒马甲',
    answer: 'AI 会根据身高、体重、穿着偏好、历史退换货和试穿记录，直接给出推荐尺码与原因。',
    solved: '69%',
    happy: '81%',
    transfer: '19%',
    complaint: '5%',
    suggestion: '增加“为什么推荐这个尺码”的解释，并附真人试穿图，降低不信任。',
    customer: '我 165/55kg，想要修身一点，应该选 M 还是 L？',
    ai: '按您的身高体重和偏修身穿法，推荐 M。这个建议是参考了最近同身材客人的试穿反馈和退换货记录。',
  },
  {
    title: '不同 SKU 的区别是什么',
    count: '196 次',
    product: '云感针织套装',
    answer: 'AI 自动生成对比卡，讲清材质、版型、适合场景和价格差异，并推送对应商品对比图。',
    solved: '74%',
    happy: '84%',
    transfer: '14%',
    complaint: '2%',
    suggestion: '从参数罗列升级成“适合谁”的推荐式表达，转化更高。',
    customer: '羽绒马甲和针织套装这两个哪个更适合通勤？',
    ai: '通勤更推荐羽绒马甲，轻便、不压个子；针织套装更适合室内和轻松场景。我可以发你一张场景对比图。',
  },
];

const MomentsApp = ({ onAddHistoryRecord }: { onAddHistoryRecord: (record: MomentsHistoryRecord) => void }) => {
  const [skuList, setSkuList] = useState(baseSkuList);
  const [selectedSkuId, setSelectedSkuId] = useState(baseSkuList[0].id);
  const [copyStyle, setCopyStyle] = useState(copyStyles[0]);
  const [imageStyle, setImageStyle] = useState(imageStyles[0]);
  const [topic, setTopic] = useState('轻盈羽绒马甲上新');
  const [selectedFormula, setSelectedFormula] = useState(copyFormulaLibrary[0].structure);
  const [formulaInputs, setFormulaInputs] = useState({
    product: '轻盈羽绒马甲',
    scene: '通勤降温这几天',
    pain: '早晚温差大，不知道穿什么才不臃肿',
    feature: '轻、暖、不压个子，还能叠搭大衣',
    proof: '165/55kg 的客人连续试了 3 次，反馈都说肩线顺、穿上不鼓',
    action: '评论区回我“马甲”，我把试穿图和尺码建议发你',
    extra: '今天 18:00 前下单还可以优先盯仓',
  });
  const [status, setStatus] = useState('idle');
  const [generationStep, setGenerationStep] = useState(0);
  const [generatedCopy, setGeneratedCopy] = useState(buildFormulaCopy(copyFormulaLibrary[0].structure, {
    product: '轻盈羽绒马甲',
    scene: '通勤降温这几天',
    pain: '早晚温差大，不知道穿什么才不臃肿',
    feature: '轻、暖、不压个子，还能叠搭大衣',
    proof: '165/55kg 的客人连续试了 3 次，反馈都说肩线顺、穿上不鼓',
    action: '评论区回我“马甲”，我把试穿图和尺码建议发你',
    extra: '今天 18:00 前下单还可以优先盯仓',
  }));
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [generatedImageNote, setGeneratedImageNote] = useState('根据当前 SKU 图和风格生成视觉成片');
  const [isGeneratingCopy, setIsGeneratingCopy] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [aiError, setAiError] = useState('');
  const [historyRecords, setHistoryRecords] = useState<MomentsHistoryRecord[]>([]);
  const [showAdvancedInputs, setShowAdvancedInputs] = useState(false);
  const [showFormulaLibrary, setShowFormulaLibrary] = useState(false);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);
  const [editorView, setEditorView] = useState<'编辑' | '预览'>('编辑');
  const [draftReady, setDraftReady] = useState(false);
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [zoomedFrame, setZoomedFrame] = useState<{ src: string; title: string } | null>(null);
  const [copyRevisionPrompt, setCopyRevisionPrompt] = useState('');
  const [imageRevisionPrompt, setImageRevisionPrompt] = useState('');
  const [scheduledAt, setScheduledAt] = useState('2026-03-20T15:00');
  const [isUploadingSku, setIsUploadingSku] = useState(false);
  const [uploadStage, setUploadStage] = useState<'uploading' | 'analyzing' | 'generating'>('uploading');
  const [detectedContext, setDetectedContext] = useState<DetectedProductContext>({
    productName: baseSkuList[0].name,
    category: inferProductCategory(baseSkuList[0].name),
    topic: buildTopicSuggestion(baseSkuList[0].name, inferProductCategory(baseSkuList[0].name)),
  });
  const selectedSku = skuList.find((item) => item.id === selectedSkuId) ?? skuList[0];
  const selectedFormulaMeta = copyFormulaLibrary.find((item) => item.structure === selectedFormula) ?? copyFormulaLibrary[0];
  const selectedFormulaCategory = getFormulaCategoryLabel(selectedFormula);
  const recommendedFormula = getRecommendedFormula(detectedContext.category);
  const formulaHint = getFormulaHint(detectedContext.category, selectedFormula);
  const hasDraft = draftReady || historyRecords.length > 0;
  const creationSteps = [
    ['1', '素材'],
    ['2', '设定'],
    ['3', '内容'],
    ['4', '出稿'],
  ] as const;
  const generationSteps = [
    '读取 SKU 素材与品牌记忆',
    '分析历史爆款结构与发布时间',
    '生成文案、封面标题和评论钩子',
    '匹配图片风格与发圈顺序',
  ];
  const fallbackFrameSrc = selectedSku.previewSrc ?? fashionModel;
  const primaryFrameSrc = generatedImages[0] ?? fallbackFrameSrc;
  const detailFrameSrc = generatedImages[1] ?? fallbackFrameSrc;
  const hookFrameSrc = generatedImages[2] ?? fallbackFrameSrc;
  const previewFrames = [
    {
      title: '封面图',
      caption: generatedImages.length ? 'AI 成片预览' : '真人主图推荐',
      src: primaryFrameSrc,
    },
    {
      title: '细节图',
      caption: generatedImages.length ? 'AI 细节延展' : '素材细节图',
      src: detailFrameSrc,
    },
    {
      title: '评论引导图',
      caption: generatedImages.length ? 'AI 互动延展' : '互动引导图',
      src: hookFrameSrc,
    },
  ];
  const canGoNext =
    currentStep === 1 ? Boolean(selectedSkuId) :
    currentStep === 2 ? Boolean(topic.trim()) :
    currentStep === 3 ? Boolean(formulaInputs.scene.trim() || formulaInputs.pain.trim() || formulaInputs.feature.trim()) :
    true;
  const isGenerating = isGeneratingCopy || isGeneratingImage || status === 'generating' || isUploadingSku;
  const loadingTitle =
    isUploadingSku && uploadStage === 'uploading' ? '正在上传素材' :
    isUploadingSku && uploadStage === 'analyzing' ? '正在识别商品' :
    isUploadingSku && uploadStage === 'generating' ? '正在生成图文' :
    isGeneratingCopy && isGeneratingImage ? '正在生成草稿' :
    isGeneratingCopy ? '正在生成文案' :
    isGeneratingImage ? '正在生成配图' :
    '处理中';
  const loadingDetail =
    isUploadingSku && uploadStage === 'uploading' ? '正在读取你上传的 SKU 文件' :
    isUploadingSku && uploadStage === 'analyzing' ? 'AI 正在分析图片内容、识别商品和主题' :
    isUploadingSku && uploadStage === 'generating' ? '正在根据素材自动生成文案和配图' :
    generationStep === 0 ? '正在读取 SKU 素材和品牌记忆' :
    generationStep === 1 ? '正在分析历史爆款结构和发布时间' :
    generationStep === 2 ? '正在生成文案和评论钩子' :
    '正在生成三张配图';
  const syncSkuContext = (
    sku: typeof baseSkuList[number],
    options?: {
      topic?: string;
      formulaSeed?: ReturnType<typeof getFormulaSeed>;
      detectedContext?: DetectedProductContext;
      formula?: string;
    }
  ) => {
    const nextTopic = options?.topic ?? `${sku.name}上新`;
    const nextFormula = options?.formula ?? selectedFormula;
    const nextInputs = options?.formulaSeed ?? getFormulaSeed(nextFormula, sku.name);
    const nextDetectedContext = options?.detectedContext ?? {
      productName: sku.name,
      category: inferProductCategory(sku.name),
      topic: nextTopic,
    };
    setSelectedSkuId(sku.id);
    setSelectedFormula(nextFormula);
    setTopic(nextTopic);
    setFormulaInputs(nextInputs);
    setDetectedContext(nextDetectedContext);
    setGeneratedCopy(buildFormulaCopy(nextFormula, nextInputs));
    setGeneratedImages(sku.previewSrc ? [sku.previewSrc, sku.previewSrc, sku.previewSrc] : []);
    setGeneratedImageNote('根据当前 SKU 图和风格生成视觉成片');
    setDraftReady(false);
    setStatus('idle');
    setEditorView('编辑');
  };
  const detectProductContextFromImage = async (
    skuName: string,
    payload?: { base64: string; dataUrl: string; mimeType: string } | null
  ) => {
    const fallbackCategory = inferProductCategory(skuName);
    const fallbackProduct = skuName;
    const fallback: DetectedProductContext = {
      productName: fallbackProduct,
      category: fallbackCategory,
      topic: buildTopicSuggestion(fallbackProduct, fallbackCategory),
    };

    if (!genAI || !payload?.base64) {
      return fallback;
    }

    try {
      const prompt = `你是私域电商的商品识别助手。请根据上传图片识别这是什么商品，并返回 JSON。
要求：
1. 只返回 JSON，不要解释。
2. category 只能是 bag、apparel、beauty、food、general 其中一个。
3. productName 用简短中文商品名，最多 8 个字。
4. topic 用一句适合朋友圈创作的短主题，最多 18 个字。

返回格式：
{"productName":"...","category":"bag","topic":"..."}`;
      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          { text: prompt },
          {
            inlineData: {
              mimeType: payload.mimeType || 'image/jpeg',
              data: payload.base64,
            },
          },
        ],
      });
      const rawText = response.text?.trim() || '';
      const parsed = JSON.parse(parseJsonFromText(rawText));
      const category = ['bag', 'apparel', 'beauty', 'food', 'general'].includes(parsed.category)
        ? parsed.category as ProductCategory
        : fallbackCategory;
      const productName = String(parsed.productName || fallbackProduct).trim() || fallbackProduct;
      const topic = String(parsed.topic || buildTopicSuggestion(productName, category)).trim() || buildTopicSuggestion(productName, category);
      return {
        productName,
        category,
        topic,
      } satisfies DetectedProductContext;
    } catch {
      return fallback;
    }
  };
  const downloadImage = async (src: string, title: string) => {
    try {
      const response = await fetch(src);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${title}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(src, '_blank', 'noopener,noreferrer');
    }
  };
  const handleSkuUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setAiError('');
    setIsUploadingSku(true);
    setUploadStage('uploading');
    const files = Array.from(event.target.files ?? []) as File[];
    if (!files.length) {
      setIsUploadingSku(false);
      return;
    }
    const imageFile = files.find((file) => file.type.startsWith('image/'));
    const payload = imageFile ? await fileToBase64Payload(imageFile) : null;
    const derivedSkuName = getSkuNameFromFiles(files);
    setUploadStage('analyzing');
    const detectedContext = await detectProductContextFromImage(derivedSkuName, payload);

    const timestamp = String(Date.now()).slice(-4);
    const newSku = {
      id: `SKU-${timestamp}`,
      name: detectedContext.productName || derivedSkuName,
      files: files.map((file) => file.name),
      insights: '新上传 SKU，建议先收集试穿反馈和评论关键词，再沉淀标准内容结构。',
      previewSrc: payload?.dataUrl || fashionModel,
      uploadedImageBase64: payload?.base64 || '',
      uploadedImageMimeType: payload?.mimeType || 'image/jpeg',
    };

    setSkuList((prev) => [newSku, ...prev]);
    const recommendedFormula = getRecommendedFormula(detectedContext.category);
    const nextTopic = detectedContext.topic;
    const nextFormulaInputs = getFormulaSeed(recommendedFormula, detectedContext.productName || derivedSkuName);
    syncSkuContext(newSku, {
      topic: nextTopic,
      formula: recommendedFormula,
      formulaSeed: nextFormulaInputs,
      detectedContext,
    });
    const nextContext: GenerateContext = {
      sku: newSku,
      topic: nextTopic,
      formula: recommendedFormula,
      formulaInputs: nextFormulaInputs,
    };
    event.target.value = '';
    setUploadStage('generating');
    setStatus('generating');
    setGenerationStep(0);
    setIsGeneratingCopy(true);
    setIsGeneratingImage(true);
    try {
      const copy = await generateCopyCore('', nextContext);
      setGeneratedCopy(copy);
      const imageResult = await generateImageCore(copy, '', nextContext);
      setGeneratedImages(imageResult.images);
      setGeneratedImageNote(imageResult.note);
      const record = {
        id: `${Date.now()}`,
        title: nextTopic || newSku.name,
        formula: recommendedFormula,
        copyStyle,
        imageStyle,
        copy,
        image: imageResult.images[0] ?? null,
        images: imageResult.images,
        createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
        baseInteraction:
          recommendedFormula.includes('提问') ? 186 :
          recommendedFormula.includes('场景共鸣') ? 142 :
          recommendedFormula.includes('对比法') ? 128 : 116,
        keywords: `${recommendedFormula.split('+').slice(0, 2).join(' / ')} / ${copyStyle}`,
      };
      setHistoryRecords((prev) => [record, ...prev].slice(0, 6));
      onAddHistoryRecord(record);
      setStatus('review');
      setEditorView('预览');
      setDraftReady(true);
    } finally {
      setIsUploadingSku(false);
      setIsGeneratingCopy(false);
      setIsGeneratingImage(false);
    }
  };
  const applyDetectedContext = () => {
    const nextProductName = detectedContext.productName.trim() || selectedSku.name;
    const nextTopic = detectedContext.topic.trim() || buildTopicSuggestion(nextProductName, detectedContext.category);
    const recommendedFormula = getRecommendedFormula(detectedContext.category);
    setSkuList((prev) =>
      prev.map((item) =>
        item.id === selectedSku.id
          ? { ...item, name: nextProductName }
          : item
      )
    );
    const nextSku = { ...selectedSku, name: nextProductName };
    syncSkuContext(nextSku, {
      topic: nextTopic,
      formula: recommendedFormula,
      formulaSeed: getFormulaSeed(recommendedFormula, nextProductName),
      detectedContext: {
        ...detectedContext,
        productName: nextProductName,
        topic: nextTopic,
      },
    });
  };

  const generateCopyCore = async (revisionPrompt = '', context?: GenerateContext) => {
    try {
      const activeFormula = context?.formula ?? selectedFormula;
      const activeTopic = context?.topic ?? topic;
      const activeInputs = context?.formulaInputs ?? formulaInputs;
      const localDraft = buildFormulaCopy(activeFormula, activeInputs);
      if (!genAI) {
        return limitCopyLength(localDraft);
      }
      const prompt = `你是私域朋友圈文案助手。请基于以下信息，输出 1 条可直接发布的朋友圈文案。要求：
1. 保持中文自然、像真人，不要像 AI 说明文。
2. 用到这个公式结构：${activeFormula}
3. 文案风格：${copyStyle}
4. 主题：${activeTopic}
5. 商品：${activeInputs.product}
6. 场景：${activeInputs.scene}
7. 痛点：${activeInputs.pain}
8. 卖点：${activeInputs.feature}
9. 证据：${activeInputs.proof}
10. 补充信息：${activeInputs.extra}
11. 行动引导：${activeInputs.action}
12. 请参考这条内部草稿，但不要机械复述：${localDraft}
13. 如果有补充修改要求，请一并吸收：${revisionPrompt || '无'}

输出要求：
- 只返回文案本身
- 严格控制在 300 字以内
- 不要加标题“生成结果”
- 不要使用 markdown`;
      const response = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return limitCopyLength(response.text?.trim() || localDraft);
    } catch (error) {
      setAiError(error instanceof Error ? error.message : '文案生成失败，已回退到本地公式结果');
      return limitCopyLength(buildFormulaCopy(context?.formula ?? selectedFormula, context?.formulaInputs ?? formulaInputs));
    }
  };

  const handleGenerate = async () => {
    setAiError('');
    setStatus('generating');
    setGenerationStep(0);
    setIsGeneratingCopy(true);
    try {
      const copy = await generateCopyCore();
      setGeneratedCopy(copy);
      setDraftReady(true);
      setStatus('review');
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const handleRegenerateCopy = async () => {
    setAiError('');
    setStatus('generating');
    setGenerationStep(1);
    setIsGeneratingCopy(true);
    try {
      const copy = await generateCopyCore(copyRevisionPrompt);
      setGeneratedCopy(copy);
      setDraftReady(true);
      setStatus('review');
    } finally {
      setIsGeneratingCopy(false);
    }
  };

  const handlePublish = () => {
    setStatus('publishing');
    setTimeout(() => setStatus('success'), 1600);
  };

  const generateImageCore = async (copyForImage: string, revisionPrompt = '', context?: GenerateContext) => {
    try {
      const activeSku = context?.sku ?? selectedSku;
      const activeTopic = context?.topic ?? topic;
      if (!genAI) {
        return {
          images: [
            activeSku.previewSrc || fashionModel,
            activeSku.previewSrc || fashionModel,
            activeSku.previewSrc || fashionModel,
          ],
          note: '未检测到 Gemini key，当前展示本地预览图',
        };
      }
      const imageVariants = [
        { label: '封面图', focus: '更适合作为朋友圈首图，突出人物与商品整体氛围，构图完整，视觉吸引力强。' },
        { label: '细节图', focus: '突出衣料、版型、细节特征，画面更近一些，适合展示卖点。' },
        { label: '评论引导图', focus: '保留商品主体，同时给出适合评论互动和私聊承接的氛围感画面。' },
      ] as const;

      const images: string[] = [];
      let latestNote = '已生成 3 张配图';

      for (const [index, variant] of imageVariants.entries()) {
        const previousVariantImage = generatedImages[index] ? dataUrlToInlineData(generatedImages[index]) : null;
        const imagePrompt = `请基于上传的 SKU 图片，生成一张适合朋友圈发布的商品视觉图。
风格：${imageStyle}
文案风格：${copyStyle}
商品主题：${activeTopic}
图片用途：${variant.label}
文案重点：${copyForImage}
额外要求：${variant.focus}
修正要求：${revisionPrompt || '无'}
要求：
1. 保留商品主体特征
2. 更像朋友圈实拍 / 生活化商业图，而不是电商详情页
3. 适合私域女装/生活方式账号发布
4. 不要添加大段文字，只保留很少量可读标题也可以
5. 如果提供了上一版图片，请在保留主要构图意图的基础上继续优化，不要完全换方向`;
        const contents = [
          { text: imagePrompt },
          ...(activeSku.uploadedImageBase64
            ? [{
                inlineData: {
                  mimeType: activeSku.uploadedImageMimeType || 'image/jpeg',
                  data: activeSku.uploadedImageBase64,
                },
              }]
            : []),
          ...(previousVariantImage && revisionPrompt.trim()
            ? [{
                inlineData: previousVariantImage,
              }]
            : []),
        ];

        let response;
        try {
          response = await genAI.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents,
          });
        } catch {
          response = await genAI.models.generateContent({
            model: 'gemini-3.1-flash-image-preview',
            contents,
          });
        }

        const parts = response.candidates?.[0]?.content?.parts || [];
        const imagePart = parts.find((part) => part.inlineData?.data);
        if (!imagePart?.inlineData?.data) {
          throw new Error(`${variant.label} 未返回图片`);
        }
        const mimeType = imagePart.inlineData.mimeType || 'image/png';
        images.push(`data:${mimeType};base64,${imagePart.inlineData.data}`);
        latestNote = parts.find((part) => part.text)?.text || latestNote;
      }

      return {
        images,
        note: latestNote,
      };
    } catch (error) {
      setAiError(error instanceof Error ? error.message : '图片生成失败');
      return {
        images: [
          (context?.sku ?? selectedSku).previewSrc || fashionModel,
          (context?.sku ?? selectedSku).previewSrc || fashionModel,
          (context?.sku ?? selectedSku).previewSrc || fashionModel,
        ],
        note: '图片生成失败，当前回退到 SKU 预览图',
      };
    }
  };

  const handleGenerateImage = async () => {
    setAiError('');
    setStatus('generating');
    setGenerationStep(2);
    setIsGeneratingImage(true);
    try {
      const result = await generateImageCore(generatedCopy, imageRevisionPrompt);
      setGeneratedImages(result.images);
      setGeneratedImageNote(result.note);
      setDraftReady(true);
      setStatus('review');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleRegenerateImages = async () => {
    setAiError('');
    setStatus('generating');
    setGenerationStep(2);
    setIsGeneratingImage(true);
    try {
      const result = await generateImageCore(generatedCopy, imageRevisionPrompt);
      setGeneratedImages(result.images);
      setGeneratedImageNote(result.note);
      setDraftReady(true);
      setStatus('review');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleGenerateAll = async () => {
    setAiError('');
    setStatus('generating');
    setGenerationStep(0);
    setIsGeneratingCopy(true);
    setIsGeneratingImage(true);
    try {
      const copy = await generateCopyCore(copyRevisionPrompt);
      setGeneratedCopy(copy);
      const imageResult = await generateImageCore(copy, imageRevisionPrompt);
      setGeneratedImages(imageResult.images);
      setGeneratedImageNote(imageResult.note);
      const record = {
        id: `${Date.now()}`,
        title: topic || selectedSku.name,
        formula: selectedFormulaMeta.structure,
        copyStyle,
        imageStyle,
        copy,
        image: imageResult.images[0] ?? null,
        images: imageResult.images,
        createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
        baseInteraction:
          selectedFormulaMeta.structure.includes('提问') ? 186 :
          selectedFormulaMeta.structure.includes('场景共鸣') ? 142 :
          selectedFormulaMeta.structure.includes('对比法') ? 128 : 116,
        keywords: `${selectedFormulaMeta.structure.split('+').slice(0, 2).join(' / ')} / ${copyStyle}`,
      };
      setHistoryRecords((prev) => [record, ...prev].slice(0, 6));
      onAddHistoryRecord(record);
      setStatus('review');
      setCurrentStep(4);
      setEditorView('预览');
      setDraftReady(true);
    } finally {
      setIsGeneratingCopy(false);
      setIsGeneratingImage(false);
    }
  };

  useEffect(() => {
    if (status !== 'generating') return;

    const timer = window.setInterval(() => {
      setGenerationStep((prev) => {
        if (prev >= generationSteps.length - 1) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, 420);

    return () => window.clearInterval(timer);
  }, [status]);

  return (
    <div className="p-6 h-full bg-gray-50 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">
        {isGenerating ? (
          <div className="sticky top-4 z-20">
            <div className="rounded-2xl border border-blue-100 bg-white/95 p-5 shadow-lg backdrop-blur">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-50">
                  <Clock className="h-5 w-5 animate-spin text-blue-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-gray-900">{loadingTitle}</div>
                  <div className="mt-1 text-sm text-gray-600">{loadingDetail}</div>
                </div>
                <div className="text-sm font-medium text-blue-700">{Math.min(generationStep + 1, generationSteps.length)}/{generationSteps.length}</div>
              </div>
              <div className="mt-4 h-2 rounded-full bg-gray-100">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 transition-all duration-500"
                  style={{ width: `${((Math.min(generationStep + 1, generationSteps.length)) / generationSteps.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        ) : null}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h3 className="font-medium flex items-center text-blue-600 text-lg">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm mr-3">1</span>
              朋友圈创作
            </h3>
          </div>
          <div className="space-y-5">
            <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50 p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center text-sm font-medium text-blue-700">
                  <Upload className="mr-2 h-4 w-4" />
                  上传 SKU
                </div>
                <label htmlFor="sku-upload" className="cursor-pointer rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-600">
                  选择文件
                </label>
                <input id="sku-upload" type="file" multiple className="hidden" onChange={handleSkuUpload} />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {skuList.slice(0, 4).map((sku) => (
                  <button
                    key={sku.id}
                    type="button"
                    onClick={() => syncSkuContext(sku)}
                    className={`block rounded-xl border px-4 py-4 text-left transition ${
                      sku.id === selectedSkuId ? 'border-blue-300 bg-white text-gray-900' : 'border-blue-100 bg-blue-50/40'
                    }`}
                  >
                    <div className="font-medium">{sku.id} {sku.name}</div>
                    <div className="mt-1 text-xs text-gray-500">{sku.files.join(' / ')}</div>
                    <div className="mt-3 text-sm leading-6 text-gray-600">{sku.insights}</div>
                  </button>
                ))}
              </div>
            </div>
            {aiError ? <div className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">{aiError}</div> : null}
          </div>
          <div className="hidden">
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {creationSteps.map(([step, label], index) => {
              const stepNo = (index + 1) as 1 | 2 | 3 | 4;
              const active = currentStep === stepNo;
              const done = currentStep > stepNo;
              return (
                <button
                  key={step}
                  type="button"
                  onClick={() => setCurrentStep(stepNo)}
                  className={`rounded-xl border px-4 py-3 text-left transition ${
                    active ? 'border-blue-300 bg-blue-50' : done ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'
                  }`}
                >
                  <div className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${active ? 'bg-blue-500 text-white' : done ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'}`}>
                    {step}
                  </div>
                  <div className="mt-2 text-sm font-medium text-gray-900">{label}</div>
                </button>
              );
            })}
          </div>

          {currentStep === 1 ? (
            <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50 p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="text-sm font-medium text-blue-700 flex items-center">
                  <Upload className="w-4 h-4 mr-2" />
                  素材
                </div>
                <label htmlFor="sku-upload" className="cursor-pointer rounded-lg bg-blue-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-600">
                  选择文件
                </label>
                <input id="sku-upload" type="file" multiple className="hidden" onChange={handleSkuUpload} />
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {skuList.slice(0, 4).map((sku) => (
                  <button
                    key={sku.id}
                    type="button"
                    onClick={() => syncSkuContext(sku)}
                    className={`block rounded-xl border px-4 py-4 text-left transition ${
                      sku.id === selectedSkuId ? 'border-blue-300 bg-white text-gray-900' : 'border-blue-100 bg-blue-50/40'
                    }`}
                  >
                    <div className="font-medium">{sku.id} {sku.name}</div>
                    <div className="mt-1 text-xs text-gray-500">{sku.files.length} 个素材文件</div>
                    <div className="mt-3 text-sm text-gray-600 leading-6">{sku.insights}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          {(currentStep === 1 || currentStep === 2) ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="text-sm font-medium text-gray-700">识别结果</div>
                <button
                  type="button"
                  onClick={applyDetectedContext}
                  className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs text-blue-700"
                >
                  应用
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[0.9fr_1.1fr_140px]">
                <label className="block rounded-xl border border-gray-200 bg-white p-4">
                  <div className="mb-2 text-xs text-gray-500">商品名</div>
                  <input
                    value={detectedContext.productName}
                    onChange={(e) => setDetectedContext((prev) => ({ ...prev, productName: e.target.value }))}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
                <label className="block rounded-xl border border-gray-200 bg-white p-4">
                  <div className="mb-2 text-xs text-gray-500">主题</div>
                  <input
                    value={detectedContext.topic}
                    onChange={(e) => setDetectedContext((prev) => ({ ...prev, topic: e.target.value }))}
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                  />
                </label>
                <div className="rounded-xl border border-gray-200 bg-white p-4">
                  <div className="mb-2 text-xs text-gray-500">类型</div>
                  <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{detectedContext.category}</div>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                推荐结构：{recommendedFormula}
              </div>
            </div>
          ) : null}

          {currentStep === 2 ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
              <div className="text-sm font-medium text-gray-700 mb-4">设定</div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr]">
                <div className="rounded-xl border border-gray-200 bg-white p-4">
                  <div className="text-xs text-gray-500 mb-1">本次主题</div>
                  <input
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                    placeholder="例如：春季上新 / 通勤大衣 / 周末互动"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                <div className="mt-4 text-sm text-gray-600">{selectedSku.name}</div>
                </div>
                <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
                  <div>
                    <div className="text-xs text-gray-500">文案风格</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {copyStyles.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setCopyStyle(item)}
                          className={`px-3 py-1 rounded-full border text-xs ${copyStyle === item ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-600 border-gray-200'}`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">图片风格</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {imageStyles.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setImageStyle(item)}
                          className={`px-3 py-1 rounded-full border text-xs ${imageStyle === item ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-white text-gray-600 border-gray-200'}`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {currentStep === 3 ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-sm font-medium text-gray-700">内容</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setFormulaInputs(getFormulaSeed(selectedFormula, selectedSku.name))}
                    className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs text-blue-700"
                  >
                    一键填充示例
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdvancedInputs((prev) => !prev)}
                    className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-600"
                  >
                    {showAdvancedInputs ? '收起高级项' : '展开高级项'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFormulaLibrary((prev) => !prev)}
                    className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs text-gray-600"
                  >
                    {showFormulaLibrary ? '收起结构' : '更换结构'}
                  </button>
                </div>
              </div>
              <div className="mb-4 rounded-xl border border-blue-100 bg-white p-4">
                <div className="text-xs text-gray-500">当前结构</div>
                <div className="mt-2 text-base font-medium text-gray-900">{selectedFormulaMeta.structure}</div>
                <div className="mt-2 text-sm leading-6 text-gray-600">{selectedFormulaMeta.scene}</div>
                {formulaHint ? (
                  <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    {formulaHint}
                  </div>
                ) : null}
              </div>
              {showFormulaLibrary ? (
                <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
                  <div className="mb-3 text-sm font-medium text-gray-700">结构库</div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {copyFormulaLibrary.slice(0, 12).map((item) => (
                      <button
                        key={item.structure}
                        type="button"
                        onClick={() => {
                          setSelectedFormula(item.structure);
                          setShowFormulaLibrary(false);
                        }}
                        className={`rounded-xl border p-4 text-left transition ${
                          selectedFormula === item.structure ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-gray-50 hover:bg-white'
                        }`}
                      >
                        <div className="text-sm font-medium text-gray-900">{item.structure}</div>
                        <div className="mt-2 text-sm leading-6 text-gray-600">{item.scene}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_1fr_1fr]">
                {[
                  ['scene', '场景 / 节点'],
                  ['pain', '痛点 / 提问'],
                  ['feature', '卖点 / 具体感受'],
                ].map(([key, label]) => (
                  <label key={key} className="block rounded-xl border border-gray-200 bg-white p-4">
                    <div className="mb-2 text-xs text-gray-500">{label}</div>
                    <textarea
                      rows={2}
                      value={formulaInputs[key as keyof typeof formulaInputs]}
                      onChange={(e) =>
                        setFormulaInputs((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                    />
                  </label>
                ))}
              </div>
              {showAdvancedInputs ? (
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {[
                    ['proof', '证据 / 对比 / 用户反馈'],
                    ['extra', '补充信息'],
                    ['action', '行动引导'],
                  ].map(([key, label]) => (
                    <label key={key} className="block rounded-xl border border-gray-200 bg-white p-4">
                      <div className="mb-2 text-xs text-gray-500">{label}</div>
                      <textarea
                        rows={2}
                        value={formulaInputs[key as keyof typeof formulaInputs]}
                        onChange={(e) =>
                          setFormulaInputs((prev) => ({
                            ...prev,
                            [key]: e.target.value,
                          }))
                        }
                        className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                      />
                    </label>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {currentStep === 4 ? (
            <div className="space-y-4">
              {aiError ? <div className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">{aiError}</div> : null}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="mb-3 text-sm font-medium text-gray-700">生成流程</div>
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {generationSteps.map((item, index) => {
                    const done = draftReady || status === 'publishing' || status === 'success' ? true : status === 'generating' && index < generationStep;
                    const active = status === 'generating' && index === generationStep;
                    return (
                      <div
                        key={item}
                        className={`rounded-lg border px-3 py-3 text-sm transition ${
                          active
                            ? 'border-blue-300 bg-blue-50 text-gray-900'
                            : done
                              ? 'border-green-200 bg-green-50 text-gray-900'
                              : 'border-gray-200 bg-gray-100 text-gray-400'
                        }`}
                      >
                        <div
                          className={`mb-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                            active
                              ? 'bg-blue-500 text-white'
                              : done
                                ? 'bg-green-500 text-white'
                                : 'bg-gray-200 text-gray-500'
                          }`}
                        >
                          {index + 1}
                        </div>
                        <div className="leading-6">{item}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4)}
              disabled={currentStep === 1}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 disabled:opacity-40"
            >
              返回
            </button>
            {currentStep < 4 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => Math.min(4, prev + 1) as 1 | 2 | 3 | 4)}
                disabled={!canGoNext}
                className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
              >
                继续
              </button>
            ) : (
              <div className="relative flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGenerateAll}
                  disabled={isGeneratingCopy || isGeneratingImage || !topic.trim()}
                  className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white disabled:opacity-40"
                >
                  生成草稿
                </button>
                <button
                  type="button"
                  onClick={() => setShowMoreActions((prev) => !prev)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  更多
                </button>
                {showMoreActions ? (
                  <div className="absolute right-0 top-12 z-20 w-40 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreActions(false);
                        handleGenerate();
                      }}
                      className="block w-full px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                    >
                      仅生成文案
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreActions(false);
                        handleGenerateImage();
                      }}
                      className="block w-full border-t border-gray-100 px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                    >
                      仅生成配图
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreActions(false);
                        handleGenerateImage();
                      }}
                      className="block w-full border-t border-gray-100 px-4 py-3 text-left text-sm text-gray-700 hover:bg-gray-50"
                    >
                      重新生成配图
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
          </div>
        </div>

        {hasDraft ? (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          {hasDraft ? (
          <>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-medium flex items-center text-green-600 text-lg">
              <span className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-sm mr-3">3</span>
              草稿
            </h3>
            <div className="flex gap-2">
              {(['编辑', '预览'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setEditorView(view)}
                  className={`rounded-full border px-3 py-1 text-sm ${
                    editorView === view ? 'border-slate-900 bg-slate-900 text-white' : 'border-gray-200 bg-white text-gray-600'
                  }`}
                >
                  {view}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_0.75fr]">
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {previewFrames.map((frame) => (
                  <div key={frame.title} className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                    <img
                      src={frame.src}
                      alt={frame.title}
                      onDoubleClick={() => setZoomedFrame({ src: frame.src, title: frame.title })}
                      className="h-28 w-full cursor-zoom-in object-cover"
                    />
                    <div className="p-3">
                      <div className="text-sm font-medium text-gray-900">{frame.title}</div>
                      <div className="mt-1 text-xs text-gray-500">{frame.caption}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-700">{editorView === '编辑' ? '文案' : '预览'}</div>
                  <div className="rounded-full bg-gray-900 px-3 py-1 text-xs text-white">{copyStyle}</div>
                </div>
                {editorView === '编辑' ? (
                  <div className="rounded-2xl bg-white p-5 shadow-sm">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-[0.9fr_1.1fr]">
                      <div className="space-y-3">
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                          <div className="text-xs text-gray-500">标题</div>
                          <input
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none"
                          />
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                          <div className="text-xs text-gray-500">配图</div>
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            {previewFrames.map((frame) => (
                              <img
                                key={frame.caption}
                                src={frame.src}
                                alt={frame.caption}
                                onDoubleClick={() => setZoomedFrame({ src: frame.src, title: frame.title })}
                                className="aspect-square w-full cursor-zoom-in rounded-lg border border-gray-200 object-cover"
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                        <div className="text-xs text-gray-500">正文</div>
                        <textarea
                          rows={14}
                          value={generatedCopy}
                          maxLength={300}
                          onChange={(e) => setGeneratedCopy(limitCopyLength(e.target.value))}
                          className="mt-2 w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm leading-7 text-gray-700 outline-none"
                        />
                        <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-500">
                          <span>{generatedImageNote}</span>
                          <span>{generatedCopy.length}/300</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[#f5f5f5] p-5 shadow-sm">
                    <div className="mx-auto max-w-md rounded-[32px] border border-gray-200 bg-white p-4 shadow-sm">
                      <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
                        <div className="text-sm font-medium text-gray-900">朋友圈</div>
                        <div className="text-xs text-gray-400">{scheduledAt.split('T')[1]}</div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-slate-900 to-blue-500" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <div className="text-[15px] font-semibold text-[#576b95]">晏老师精选</div>
                              <div className="mt-0.5 text-xs text-gray-400">{scheduledAt.replace('T', ' ')}</div>
                            </div>
                            <div className="rounded bg-gray-100 px-2 py-1 text-[11px] text-gray-500">•••</div>
                          </div>
                          <div className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-gray-900">{generatedCopy}</div>
                          <div className="mt-4 grid grid-cols-3 gap-1.5">
                            {previewFrames.map((frame) => (
                              <img
                                key={frame.caption}
                                src={frame.src}
                                alt={frame.caption}
                                onDoubleClick={() => setZoomedFrame({ src: frame.src, title: frame.title })}
                                className="aspect-square w-full cursor-zoom-in rounded object-cover"
                              />
                            ))}
                          </div>
                          <div className="mt-3 text-xs text-gray-400">新加坡</div>
                          <div className="mt-3 rounded-lg bg-[#f7f7f7] px-3 py-2 text-sm text-[#576b95]">
                            赞 / 评论
                          </div>
                          <div className="mt-2 rounded-lg bg-[#f7f7f7] px-3 py-2 text-sm text-gray-500">
                            活动部长-李立一 觉得很适合通勤
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                <div className="text-sm font-medium text-blue-700 mb-2">信息</div>
                <div className="space-y-2 text-sm text-gray-700">
                  <div>SKU：{selectedSku.name}</div>
                  <div>素材：{selectedSku.files.join(' / ')}</div>
                  <div>风格：{copyStyle} + {imageStyle}</div>
                  <div>发布时间：{scheduledAt.replace('T', ' ')}</div>
                  <div>状态：{status === 'success' ? '已发布' : status === 'publishing' ? '发布中' : isGeneratingCopy || isGeneratingImage ? '生成中' : '待发布'}</div>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm font-medium text-gray-700">发布时间</div>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="mt-3 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                />
                <div className="mt-3 rounded-lg bg-white px-3 py-3 text-sm text-gray-600">
                  计划发布：{scheduledAt.replace('T', ' ')}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm font-medium text-gray-700">二次修正</div>
                <div className="mt-4 space-y-4">
                  <label className="block rounded-xl border border-gray-200 bg-white p-4">
                    <div className="mb-2 text-xs text-gray-500">文案提示</div>
                    <textarea
                      rows={3}
                      value={copyRevisionPrompt}
                      onChange={(e) => setCopyRevisionPrompt(e.target.value)}
                      placeholder="例如：弱化销售感，增加通勤场景，更像主理人口吻"
                      className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={handleRegenerateCopy}
                      disabled={isGeneratingCopy || !draftReady}
                      className="mt-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 disabled:opacity-40"
                    >
                      二次生成文案
                    </button>
                  </label>
                  <label className="block rounded-xl border border-gray-200 bg-white p-4">
                    <div className="mb-2 text-xs text-gray-500">图片提示</div>
                    <textarea
                      rows={3}
                      value={imageRevisionPrompt}
                      onChange={(e) => setImageRevisionPrompt(e.target.value)}
                      placeholder="例如：更高级一点，减少人物，突出产品细节"
                      className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="button"
                      onClick={handleRegenerateImages}
                      disabled={isGeneratingImage || !draftReady}
                      className="mt-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 disabled:opacity-40"
                    >
                      二次生成图片
                    </button>
                  </label>
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="text-sm font-medium text-gray-700">列表</div>
                </div>
                <div className="space-y-3">
                  {historyRecords.length ? historyRecords.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setGeneratedCopy(item.copy);
                        setGeneratedImages(item.images?.length ? item.images : item.image ? [item.image, item.image, item.image] : []);
                        setGeneratedImageNote(`历史记录载入 · ${item.createdAt}`);
                        setSelectedFormula(item.formula);
                        setCopyStyle(item.copyStyle);
                        setImageStyle(item.imageStyle);
                        setTopic(item.title);
                      }}
                      className="block w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-left hover:bg-gray-50"
                    >
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-medium text-gray-900">{item.title}</div>
                        <div className="text-xs text-gray-500">{item.createdAt}</div>
                      </div>
                      <div className="mt-1 text-xs text-gray-500">{item.formula} · {item.copyStyle} · {item.imageStyle}</div>
                      <div className="mt-2 line-clamp-2 text-sm leading-6 text-gray-600">{item.copy}</div>
                    </button>
                  )) : (
                    <div className="rounded-xl border border-dashed border-gray-200 bg-white px-4 py-6 text-center text-sm text-gray-500">
                      暂无草稿
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          </>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 px-6 py-12 text-center">
              <div className="text-base font-medium text-gray-900">还没有草稿</div>
              <div className="mt-2 text-sm text-gray-500">完成上面的内容后，点击“生成草稿”。</div>
            </div>
          )}
          <div className="flex justify-end mt-6">
            {status === 'review' && (
              <div className="flex gap-3">
                <button className="px-6 py-2.5 rounded-lg border border-gray-200 bg-white font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                  保存草稿
                </button>
                <button
                  className="px-6 py-2.5 bg-[#07C160] text-white rounded-lg font-medium hover:bg-green-600 transition-colors flex items-center"
                  onClick={handlePublish}
                >
                  <Send className="w-4 h-4 mr-2" />
                  加入发布队列
                </button>
              </div>
            )}
            {status === 'publishing' && (
              <div className="flex items-center text-gray-500 px-4 py-2">
                <Clock className="animate-spin w-5 h-5 mr-2 text-blue-500" />
                <span>提交中...</span>
              </div>
            )}
            {status === 'success' && (
              <div className="flex items-center text-[#07C160] px-4 py-2">
                <CheckCircle className="w-5 h-5 mr-2" />
                <span className="font-medium">已加入发布队列</span>
              </div>
            )}
          </div>
        </div>
        ) : null}

        {zoomedFrame ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-6"
            onClick={() => setZoomedFrame(null)}
          >
            <div
              className="w-full max-w-5xl rounded-2xl bg-white p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-medium text-gray-900">{zoomedFrame.title}</div>
                  <div className="mt-1 text-sm text-gray-500">双击图片下载</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadImage(zoomedFrame.src, zoomedFrame.title)}
                    className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700"
                  >
                    下载
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomedFrame(null)}
                    className="rounded-full border border-slate-900 bg-slate-900 px-4 py-2 text-sm text-white"
                  >
                    关闭
                  </button>
                </div>
              </div>
              <img
                src={zoomedFrame.src}
                alt={zoomedFrame.title}
                onDoubleClick={() => downloadImage(zoomedFrame.src, zoomedFrame.title)}
                className="max-h-[75vh] w-full rounded-xl object-contain"
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const CustomerCareApp = () => {
  const [status, setStatus] = useState('review');
  const [activeIssue, setActiveIssue] = useState(issueOptions[0]);

  return (
    <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
      <div className="w-full space-y-5">
        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-700">
                Customer Care
              </div>
              <h3 className="flex items-center text-lg font-semibold text-slate-900">
                <Heart className="mr-2 h-5 w-5 text-rose-500" />
                客户关怀
              </h3>
              <p className="mt-2 text-sm text-slate-500">围绕高频问题、标准话术和批量触达能力，统一查看服务效果与优化建议。</p>
            </div>
            <div className="text-xs text-slate-500">近 72 小时口径</div>
          </div>

          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['三天内收到消息', '1,286', '客户咨询总量'],
              ['咨询最多的问题', '多久发货，今天能出库吗？', '物流咨询占比最高'],
              ['咨询最多的产品', '轻盈羽绒马甲', '高互动 SKU'],
              ['咨询最少的产品', '商务羊毛大衣', '需补足内容曝光'],
            ].map(([title, value, note]) => (
              <div key={title} className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-5">
                <div className="text-xs font-medium text-slate-500">{title}</div>
                <div className="mt-3 text-xl font-semibold text-slate-900">{value}</div>
                <div className="mt-2 text-sm text-slate-500">{note}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
            <div className="border-b border-slate-100 px-6 py-4">
              <h4 className="flex items-center text-lg font-semibold text-slate-900">
                <MessageCircle className="mr-2 h-5 w-5 text-indigo-500" />
                高频问题分析
              </h4>
            </div>
            <div className="space-y-4 p-5">
              {issueOptions.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => setActiveIssue(item)}
                  className={`block w-full rounded-[20px] border p-4 text-left transition ${
                    activeIssue.title === item.title ? 'border-blue-200 bg-blue-50/70' : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-900">{item.title}</div>
                      <div className="mt-1 text-sm text-slate-500">{item.count} · {item.product}</div>
                    </div>
                    {index === 0 ? <span className="rounded-full bg-blue-600 px-2.5 py-1 text-xs text-white">当前高频第一</span> : null}
                  </div>
                  <div className="mt-4 overflow-x-auto rounded-[16px] border border-slate-200 bg-white">
                    <table className="min-w-full table-fixed text-xs">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          {['解决', '满意', '转人工', '投诉'].map((label) => (
                            <th key={label} className="border-b border-slate-100 px-3 py-2 font-medium">{label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="text-slate-900">
                          {[item.solved, item.happy, item.transfer, item.complaint].map((value) => (
                            <td key={value} className="px-3 py-3 text-center font-semibold">{value}</td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </button>
              ))}
              <div className="rounded-[20px] border border-blue-100 bg-blue-50 p-4">
                <div className="mb-3 text-sm font-medium text-blue-700">结果</div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                  {[
                    ['AI 处理量', '913 条'],
                    ['减少人工工时', '46 小时'],
                    ['预计节省成本', '¥18,640'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-[14px] border border-white bg-white px-3 py-3 text-center">
                      <div className="text-xs text-slate-500">{label}</div>
                      <div className="mt-1 font-semibold text-slate-900">{value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h4 className="flex items-center text-lg font-semibold text-slate-900">
                <CheckCircle className="mr-2 h-5 w-5 text-emerald-500" />
                话术审核与优化建议
              </h4>
              <div className="text-xs text-slate-500">{activeIssue.title}</div>
            </div>
            <div className="space-y-4 p-5">
              <div className="rounded-[18px] border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-sm font-medium text-slate-700">当前高频问题标准回答</div>
                <div className="mt-2 text-sm leading-7 text-slate-700">{activeIssue.answer}</div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[18px] border border-emerald-100 bg-emerald-50 p-4">
                  <div className="text-sm font-medium text-emerald-700">效果数据</div>
                  <div className="mt-2 space-y-2 text-sm text-slate-700">
                    <div>{activeIssue.solved} 解决了问题</div>
                    <div>{activeIssue.happy} 客户表示满意</div>
                    <div>{activeIssue.transfer} 客户申请转人工</div>
                    <div>{activeIssue.complaint} 客户投诉了</div>
                  </div>
                </div>
                <div className="rounded-[18px] border border-amber-100 bg-amber-50 p-4">
                  <div className="text-sm font-medium text-amber-700">建议优化的话术</div>
                  <div className="mt-2 text-sm leading-7 text-slate-700">{activeIssue.suggestion}</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-[18px] border border-slate-200">
                <table className="min-w-full table-fixed">
                  <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                    <tr>
                      {['当前标准话术', '优化方向'].map((item) => (
                        <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-sm text-slate-700">
                    <tr>
                      <td className="px-5 py-4 align-top leading-7">{activeIssue.answer}</td>
                      <td className="px-5 py-4 align-top leading-7">{activeIssue.suggestion}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="rounded-[18px] border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 text-sm font-medium text-slate-700">对话演示</div>
                <div className="space-y-3">
                  <div className="ml-auto max-w-xl rounded-[18px] bg-blue-600 px-4 py-3 text-sm text-white">{activeIssue.customer}</div>
                  <div className="max-w-xl rounded-[18px] border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">{activeIssue.ai}</div>
                </div>
              </div>

              <div className="rounded-[18px] border border-blue-100 bg-blue-50 p-4">
                <div className="mb-2 text-sm font-medium text-blue-700">能力</div>
                <div className="space-y-2 text-sm text-slate-700">
                  <div>1. 短期先接管重复咨询，直接降低人工客服成本</div>
                  <div>2. 长期沉淀高满意话术、失败案例和投诉原因</div>
                  <div>3. 打通 SKU、尺码、物流、售后规则，回复更稳定</div>
                  <div>4. 将优秀人工客服经验沉淀为公司资产，而不是个人能力</div>
                </div>
              </div>

              <div className="overflow-hidden rounded-[18px] border border-slate-200">
                <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-sm font-medium text-slate-700">客服发送卡片演示</div>
                <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
                  {[
                    [fashionModel, '商品卡：主图推荐'],
                    [clothingFlatlay, '尺码卡：同身材反馈'],
                    [campaignShot, '物流卡：当日出库承诺'],
                  ].map(([src, label]) => (
                    <div key={label} className="overflow-hidden rounded-[16px] border border-slate-200 bg-white">
                      <img src={src as string} alt={label as string} className="h-24 w-full object-cover" />
                      <div className="p-3 text-xs text-slate-600">{label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-100 px-6 py-4 md:flex-row md:items-center md:justify-end">
              {status === 'success' && (
                <div className="flex items-center text-sm text-emerald-600">
                  <CheckCircle className="mr-1.5 h-4 w-4" /> 已加入推送队列，后续将收集回复数据
                </div>
              )}
              <button
                className="inline-flex items-center justify-center rounded-full bg-emerald-500 px-6 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-600 disabled:opacity-50"
                onClick={() => setStatus('success')}
                disabled={status === 'success'}
              >
                <Send className="mr-2 h-4 w-4" /> 按标签批量推送
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DataAnalysisApp = ({ momentsHistory }: { momentsHistory: MomentsHistoryRecord[] }) => {
  const trendTone = (direction: 'up' | 'down') =>
    direction === 'up'
      ? { color: 'text-emerald-600', arrow: '↑' }
      : { color: 'text-red-500', arrow: '↓' };
  const channels = {
    小程序: {
      title: '小程序（内容社区）',
      total: '56,792',
      growthLabel: '新增用户',
      growthValue: '2,386',
      growthDelta: '3.6%',
      growthDirection: 'down' as const,
      qualityLabel: '平均停留',
      qualityValue: '95.78s',
      qualityDelta: '12.9s',
      qualityDirection: 'up' as const,
      issue: '跳转路径过长导致流失',
      highlight: '话题 #百变女神 发帖数量虽下降，但发帖质量提升，平均停留时间延长。',
      problem: '入口过长、跳转层级深，导致内容兴趣没能顺利承接到转化动作。',
      strategy: '优化首页分类，把品牌速递 / 求助圈 / 搜一搜入口拆细，并开始按入口记录迭代数据。',
    },
    公众号: {
      title: '公众号',
      total: '1,724,178',
      growthLabel: '周新增粉丝 / 净增',
      growthValue: '23,704 / 13,135',
      growthDelta: '49%',
      growthDirection: 'down' as const,
      qualityLabel: '本周增长率',
      qualityValue: '0.76%',
      qualityDelta: '0.76%',
      qualityDirection: 'up' as const,
      issue: '停推 + 菜单素材弱，导致整体新增下滑',
      highlight: '搜一搜引流占比达到 5%，说明外部搜索入口有潜力。',
      problem: '停推叠加菜单素材问题，导致新增粉丝与引流整体下滑。',
      strategy: '菜单拆成营销活动 / 小程序 / 工具栏；新客偏教育内容，老客偏活动福利与热点。',
    },
    企业微信: {
      title: '企业微信',
      total: '23万+',
      growthLabel: '新增',
      growthValue: '3,153',
      growthDelta: '1.79%',
      growthDirection: 'up' as const,
      qualityLabel: '朋友圈互动环比',
      qualityValue: '49%',
      qualityDelta: '49%',
      qualityDirection: 'down' as const,
      issue: '朋友圈互动环比下降 49%',
      highlight: '新增 3,153，增长率 1.79%，活动 1 效果加强。',
      problem: '朋友圈互动与 1v1 关怀回复率一起下降，新增虽然涨了，但养熟和承接在变弱。',
      strategy: '先用利益点承接到企微，再做 2-3 个月品牌教育，最后再发礼品，按生命周期重做运营。',
    },
  } as const;

  const contentViews = {
    发布时间: {
      left: [
        ['15:00 发布', '平均互动 838.29', 'w-full bg-blue-500'],
        ['21:00 发布', '平均互动 181.00', 'w-[28%] bg-cyan-500'],
        ['10:30 发布', '平均互动 98.14', 'w-[16%] bg-emerald-500'],
      ],
      right: [
        ['结论', '15:00 是这周最该优先测试的强时段。'],
        ['适合内容', '互动栏目、有奖活动、找不同、猜谜语。'],
        ['风险', '10:30 更适合信息告知，不适合冲互动峰值。'],
        ['动作', '内容工厂应按栏目自动推荐发布时间。'],
      ],
    },
    栏目类型: {
      left: [
        ['小互动1-有奖', '单条互动 2,975', 'w-full bg-blue-500'],
        ['无奖互动', '平均互动 1,253.5', 'w-[42%] bg-cyan-500'],
        ['权益分享', '平均互动 66.67', 'w-[8%] bg-emerald-500'],
      ],
      right: [
        ['互动王者', '有奖小互动是本周绝对峰值。'],
        ['稳定栏目', '无奖互动说明互动不一定必须靠奖品。'],
        ['弱势栏目', '权益分享已经出现老用户疲劳。'],
        ['动作', '减少固定权益类，增加互动游戏栏目。'],
      ],
    },
  } as const;
  const weeklyReportCards = [
    ['好友总人数', '23,486'],
    ['下周目的指标', '平均互动次数 65+'],
    ['本周平均互动数', '53.21'],
    ['上周平均互动数', '63.01'],
  ] as const;
  const topColumns = [
    ['有奖小互动', '互动数 = 2975', '关键词：找不同 / 找一找 / 礼品'],
    ['无奖小互动', '互动数 = 1618', '关键词：测一测 / 猜谜语 / 动物 / 奶牛'],
    ['产品信息', '互动数 = 133', '关键词：来辟谣 / 颜色差异 / 批次性差异'],
  ] as const;
  const bottomColumns = [
    ['权益分享', '互动数 = 32', '关键词：生日礼 / 领取礼品'],
    ['权益分享', '互动数 = 53', '关键词：成长礼 / 识别二维码'],
    ['知识分享', '互动数 = 55', '关键词：秋季咳嗽 / 症状 / 护理'],
  ] as const;
  const contentAnalysis = {
    metric: '本周平均互动数 53.21，上周平均互动数 63.01，环比上周下降 15.5%。',
    reason: '本周对于 A 类会员单独推送信息，由于 A 类会员体量较少，所以造成本周整体互动量有所下降；本周内容新增增加 2 条权益分享，减少活动信息分享，老会员对固有权益认知度高，互动量偏低。',
    columns: [
      '【小七来辟谣】环比上周降低 61%。受活动积分影响，且咨询过本问题的会员较多。调整策略，优先选择高频咨询的问题。',
      '【有奖互动】环比上周下降 16.9%。本周主要投放产品信息栏目，其中有一条信息仅对部分标签会员可见，所以互动量有明显下降。',
      '【品牌信息】环比上周上升 135.5%。受活动礼品影响，会员更偏好春季出游场景的礼品。',
      '【找一找互动】环比增长 140.3%。本周采用新模式互动，用游戏的形式增加乐趣，配合品牌元素，激发用户互动。',
      '【生活分享】分享类（除互动以外的栏目）互动率占 30%。用户对科学喂养兴趣更深，多数互动来源于对喂养技巧的疑问和深度探究。后续将结合热点、时令节点、宝宝成长周期，以及拓展宝妈个人成长/悦己内容，提高用户共鸣和关注度。',
    ],
  } as const;
  const momentsTableRows = [
    ['10月24日', '10:30', '活动信息', '184', '场景：活动预告｜情绪：权益期待｜行动：预约参与', '中等，适合信息告知'],
    ['10月24日', '15:00', '小互动1-有奖', '2975', '场景：找不同｜情绪：礼品刺激｜行动：评论参与', '绝对峰值，应重点复用'],
    ['10月24日', '21:00', '权益分享', '115', '人群：老会员｜亮点：生日礼｜行动：领取礼品', '偏弱，不适合做主栏目'],
    ['10月25日', '10:30', '知识技巧-小七来辟谣', '133', '痛点：认知误区｜亮点：问题解释｜情绪：安心', '适合围绕高频问题做内容'],
    ['10月25日', '15:00', '无奖互动', '1618', '场景：测一测｜情绪：轻松参与｜行动：猜谜互动', '稳定强互动栏目'],
    ['10月25日', '21:00', '用户好评-感恩有你', '117', '人群：老客反馈｜亮点：真实评价｜情绪：信任', '可信，但不够强互动'],
    ['10月28日', '10:30', '社区联动', '142', '场景：社区串联｜产品：品牌元素｜行动：继续浏览', '可继续放大'],
    ['10月29日', '10:30', '产品信息', '126', '产品：颜色差异｜亮点：批次解释｜情绪：减少疑虑', '适合结合问题做解释型内容'],
  ] as const;
  const wordRootDimensions = {
    场景: [
      '转奶期', '小月龄', '带娃', '通勤', '上新', '节日', '活动', '互动', '评论区', '私聊', '找不同', '猜谜语', '测一测', '出游',
    ],
    人群: [
      '新手妈妈', '转奶期宝宝', '小月龄宝宝', '易敏宝宝', '职场宝妈', '体质弱宝宝', '宝妈', '女生', '通勤党', '学生党', '小个子', '老会员',
    ],
    产品: [
      '奶粉', '羊奶粉', '羽绒马甲', '针织套装', '皮包', '托特包', '腋下包', '大衣', '礼品', '产品信息',
    ],
    痛点: [
      '便秘', '上火', '不吸收', '胀气', '哭闹', '怕过敏', '踩雷', '喂养焦虑', '没时间', '不会穿', '不单薄', '不好搭', '容量小', '显廉价',
    ],
    亮点: [
      '好吸收', '不上火', '长肉', '易消化', '低敏', '转奶友好', '口感清淡', '宝宝爱喝', '轻', '暖', '百搭', '容量大', '质感好', '批次差异', '问题解释',
    ],
    情绪: [
      '安心', '放心', '省心', '不焦虑', '少走弯路', '夜里更踏实', '全家都安心', '高级', '精致', '轻松', '信任', '期待',
    ],
    行动: [
      '闭眼入', '宝妈必囤', '放心拍', '趁活动囤', '评论区回我', '私我', '领取礼品', '预约参与', '评论参与',
    ],
  } as const;
  const extractWordRootGroups = (text: string, title = '') => {
    const source = `${title} ${text}`.toLowerCase();
    return Object.entries(wordRootDimensions).map(([dimension, roots]) => {
      const matched = roots.filter((root) => source.includes(root.toLowerCase())).slice(0, 2);
      return [dimension, matched] as const;
    }).filter(([, matched]) => matched.length);
  };
  const extractWordRoots = (text: string, title = '') => {
    const picked = extractWordRootGroups(text, title);

    if (!picked.length) {
      return '场景：待补充｜人群：待识别｜亮点：待提取';
    }

    return picked
      .slice(0, 3)
      .map(([dimension, matched]) => `${dimension}：${matched.join(' / ')}`)
      .join('｜');
  };
  const trendSeries = [
    ['03/13', 63.01],
    ['03/14', 57.3],
    ['03/15', 59.6],
    ['03/16', 54.8],
    ['03/17', 53.21],
    ['03/18', 61.5],
    ['03/19', 65.0],
  ] as const;
  const trendValues = trendSeries.map(([, value]) => value);
  const trendMax = Math.max(...trendValues);
  const trendMin = Math.min(...trendValues);
  const trendAxisValues = [trendMax, (trendMax + trendMin) / 2, trendMin].map((value) => Number(value.toFixed(1)));
  const [aiAskInput, setAiAskInput] = useState(
    momentsHistory[0]?.copy || '新手妈妈如果总担心宝宝肠胃弱、容易上火，这条内容可以先从吸收和安心感切入。'
  );
  const generatedRows = momentsHistory.map((item, index) => {
    const interaction = Math.round(item.baseInteraction * (index === 0 ? 1.24 : 1.12));
    const status = interaction >= 160 ? '可沉淀复用' : '需继续优化';
    const judgment = `T+1 累计回收 · ${interaction} 互动`;
    return ([
      '本周新增',
      item.createdAt.slice(11, 16),
      item.title,
      `${interaction}`,
      extractWordRoots(item.copy, item.title),
      `${status} · ${judgment} · ${item.createdAt}`,
    ] as const);
  });

  const [activeChannel, setActiveChannel] = useState<keyof typeof channels>('企业微信');
  const [activeContentView, setActiveContentView] = useState<keyof typeof contentViews>('发布时间');
  const [activeMomentsPanel, setActiveMomentsPanel] = useState<'周报解读' | '数据明细表'>('周报解读');
  const channel = channels[activeChannel];
  const contentView = contentViews[activeContentView];
  const aiRootGroups = extractWordRootGroups(aiAskInput);
  const aiRootSummary = extractWordRoots(aiAskInput);
  const strategyRows = [
    ['当前渠道', channel.title, channel.highlight],
    ['关键问题', channel.issue, channel.problem],
    ['建议动作', '进入专项优化', channel.strategy],
  ] as const;
  const aiDimensionRows = aiRootGroups.length
    ? aiRootGroups.map(([dimension, matched]) => [dimension, matched.join(' / '), '已识别'] as const)
    : [['待识别', '请输入文案内容后提取词根', '暂无数据'] as const];
  const contentRankingRows = [
    ...topColumns.map(([title, score, keywords], index) => [`TOP ${index + 1}`, title, score, keywords, '重点放大'] as const),
    ...bottomColumns.map(([title, score, keywords], index) => [`LOW ${index + 1}`, title, score, keywords, '建议降权'] as const),
  ];
  const momentsInteractionRanking = [...topColumns, ...bottomColumns]
    .map(([title, score, keywords], index) => {
      const match = score.match(/(\d+)/);
      const value = match ? Number(match[1]) : 0;
      return {
        rank: index + 1,
        title,
        value,
        keywords,
      };
    })
    .sort((a, b) => b.value - a.value);
  const rankingMax = Math.max(...momentsInteractionRanking.map((item) => item.value), 1);
  const publishTimeChart = contentViews['发布时间'].left.map(([label, value]) => {
    const match = value.match(/(\d+(\.\d+)?)/);
    return {
      label,
      value: match ? Number(match[1]) : 0,
    };
  });
  const publishTimeMax = Math.max(...publishTimeChart.map((item) => item.value), 1);
  const contentTypeMix = momentsTableRows.reduce(
    (acc, row) => {
      const title = row[2];
      if (/互动|找|测|猜/.test(title)) acc.interactive += 1;
      else acc.informative += 1;
      return acc;
    },
    { interactive: 0, informative: 0 }
  );
  const contentTypeTotal = Math.max(contentTypeMix.interactive + contentTypeMix.informative, 1);
  const interactivePercent = Math.round((contentTypeMix.interactive / contentTypeTotal) * 100);
  const trendChartPoints = trendSeries
    .map(([, value], index) => {
      const x = (index / Math.max(trendSeries.length - 1, 1)) * 100;
      const y = 100 - ((value - trendMin) / Math.max(trendMax - trendMin, 1)) * 100;
      return `${x},${y}`;
    })
    .join(' ');
  const timeLabels = ['03-16', '03-17', '03-18', '03-19', '03-20', '03-21', '03-22'] as const;
  const channelBiCharts = {
    小程序: {
      users: [42700, 44100, 45500, 47200, 49800, 52100, 56792],
      fans: [
        { label: '内容触达', values: [1800, 1920, 2010, 2140, 2210, 2290, 2386], color: '#3b82f6' },
        { label: '私聊承接', values: [760, 820, 860, 910, 980, 1040, 1110], color: '#14b8a6' },
        { label: '成交转化', values: [260, 290, 310, 340, 360, 390, 430], color: '#f59e0b' },
      ],
      metrics: [
        { label: '内容互动', values: [44, 46, 49, 52, 56, 59, 62], color: '#3b82f6' },
        { label: '转化效率', values: [28, 29, 31, 34, 36, 39, 41], color: '#f59e0b' },
      ],
    },
    公众号: {
      users: [1762000, 1758000, 1751000, 1749000, 1746000, 1743200, 1724178],
      fans: [
        { label: '内容触达', values: [24100, 23800, 23600, 23200, 22950, 22600, 23704], color: '#3b82f6' },
        { label: '菜单引流', values: [6800, 6500, 6300, 6100, 5900, 5600, 5200], color: '#14b8a6' },
        { label: '净增粉丝', values: [15800, 14900, 14500, 14000, 13700, 13300, 13135], color: '#f59e0b' },
      ],
      metrics: [
        { label: '本周增长率', values: [1.12, 1.04, 0.98, 0.91, 0.86, 0.82, 0.76], color: '#3b82f6' },
        { label: '留存质量', values: [65, 63, 61, 60, 58, 57, 56], color: '#8b5cf6' },
      ],
    },
    企业微信: {
      users: [218000, 220500, 223200, 226800, 229400, 231500, 233000],
      fans: [
        { label: '新增粉丝', values: [2410, 2520, 2660, 2790, 2920, 3040, 3153], color: '#3b82f6' },
        { label: '群活跃粉丝', values: [920, 980, 1050, 1130, 1210, 1280, 1360], color: '#14b8a6' },
        { label: '私域沉淀', values: [410, 460, 520, 590, 650, 710, 790], color: '#f59e0b' },
      ],
      metrics: [
        { label: '朋友圈互动', values: [58, 60, 63, 66, 68, 70, 49], color: '#3b82f6' },
        { label: '留存质量', values: [54, 56, 59, 61, 64, 67, 69], color: '#8b5cf6' },
      ],
    },
  } as const;
  const activeBi = channelBiCharts[activeChannel];
  const createTicks = (values: readonly number[], count = 4) => {
    const max = Math.max(...values);
    const min = Math.min(...values);
    const span = Math.max(max - min, 1);
    return Array.from({ length: count }, (_, index) => {
      const ratio = index / (count - 1);
      const value = max - ratio * span;
      return Number(value.toFixed(value < 10 ? 2 : 0));
    });
  };
  const formatYAxis = (value: number, unit: string) => {
    if (unit === '用户数') {
      if (value >= 10000) return `${(value / 10000).toFixed(1)}万`;
      return `${Math.round(value)}`;
    }
    if (unit === '粉丝数') {
      return `${Math.round(value)}`;
    }
    return `${Number(value.toFixed(value < 10 ? 2 : 0))}`;
  };
  const renderBiLineChart = ({
    title,
    yAxisLabel,
    series,
  }: {
    title: string;
    yAxisLabel: string;
    series: Array<{ label: string; values: readonly number[]; color: string }>;
  }) => {
    const width = 360;
    const height = 220;
    const margin = { top: 18, right: 14, bottom: 34, left: 48 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const flatValues = series.flatMap((item) => [...item.values]);
    const min = Math.min(...flatValues);
    const max = Math.max(...flatValues);
    const span = Math.max(max - min, 1);
    const ticks = createTicks(flatValues);
    const getX = (index: number) => margin.left + (index / Math.max(timeLabels.length - 1, 1)) * plotWidth;
    const getY = (value: number) => margin.top + (1 - (value - min) / span) * plotHeight;

    return (
      <div className="rounded-[18px] border border-slate-200 bg-slate-50/70 p-5">
        <div className="mb-1 text-sm font-medium text-slate-900">{title}</div>
        <div className="mb-3 text-xs font-medium text-slate-400">Y轴：{yAxisLabel}</div>
        <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full">
          {ticks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line x1={margin.left} y1={y} x2={width - margin.right} y2={y} stroke="#dbe4f0" strokeDasharray="4 4" />
                <text x={margin.left - 10} y={y + 4} textAnchor="end" fontSize="11" fill="#94a3b8">
                  {formatYAxis(tick, yAxisLabel)}
                </text>
              </g>
            );
          })}
          {series.map((item) => {
            const points = item.values.map((value, index) => `${getX(index)},${getY(value)}`).join(' ');
            return (
              <g key={item.label}>
                <polyline fill="none" stroke={item.color} strokeWidth="2.5" points={points} />
                {item.values.map((value, index) => (
                  <circle key={`${item.label}-${index}`} cx={getX(index)} cy={getY(value)} r="3" fill={item.color} />
                ))}
              </g>
            );
          })}
          {timeLabels.map((label, index) => (
            <text key={label} x={getX(index)} y={height - 10} textAnchor="middle" fontSize="11" fill="#94a3b8">
              {label}
            </text>
          ))}
        </svg>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
          {series.map((item) => (
            <div key={item.label} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.label}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
      <div className="w-full space-y-5">
            <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <h3 className="flex items-center text-lg font-semibold text-slate-900">
                  <PieChart className="mr-2 h-5 w-5 text-blue-500" />
                  私域经营总表
                </h3>
              </div>
              <div className="grid gap-4 p-4 xl:grid-cols-3">
                {(Object.keys(channels) as Array<keyof typeof channels>).map((key) => {
                  const item = channels[key];
                  const active = key === activeChannel;
                  const growthTone = trendTone(item.growthDirection);
                  const qualityTone = trendTone(item.qualityDirection);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveChannel(key)}
                      className={`rounded-[18px] border p-5 text-left transition ${
                        active
                          ? 'border-blue-300 bg-[linear-gradient(180deg,#edf5ff,#e6f0ff)] shadow-[0_12px_28px_rgba(98,142,255,0.16)]'
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      <div className="text-[15px] font-semibold text-slate-900">{item.title}</div>
                      <div className="mt-6 text-5xl font-semibold tracking-tight text-slate-950">{item.total}</div>
                      <div className="mt-5 space-y-2 text-sm text-slate-700">
                        <div>
                          {item.growthLabel} {item.growthValue}
                          <span className={`ml-2 font-medium ${growthTone.color}`}>{growthTone.arrow} {item.growthDelta}</span>
                        </div>
                        <div>
                          {item.qualityLabel} {item.qualityValue}
                          <span className={`ml-2 font-medium ${qualityTone.color}`}>{qualityTone.arrow} {item.qualityDelta}</span>
                        </div>
                      </div>
                      <div className={`mt-5 rounded-[12px] border px-4 py-3 text-sm ${
                        active ? 'border-blue-200 bg-white text-blue-700' : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}>
                        问题：{item.issue}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div className="grid gap-4 border-t border-slate-100 p-4 xl:grid-cols-3">
                {renderBiLineChart({
                  title: '近7天用户趋势',
                  yAxisLabel: '用户数',
                  series: [
                    {
                      label: '用户数',
                      values: activeBi.users,
                      color: '#3b82f6',
                    },
                  ],
                })}
                {renderBiLineChart({
                  title: '近7天粉丝趋势',
                  yAxisLabel: '粉丝数',
                  series: activeBi.fans.map((item) => ({
                    label: item.label,
                    values: item.values,
                    color: item.color,
                  })),
                })}
                {renderBiLineChart({
                  title: '核心指标趋势',
                  yAxisLabel: '指标值',
                  series: activeBi.metrics.map((item) => ({
                    label: item.label,
                    values: item.values,
                    color: item.color,
                  })),
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.02fr_0.98fr]">
              <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <h3 className="flex items-center text-lg font-semibold text-slate-900">
                    <Activity className="mr-2 h-5 w-5 text-indigo-500" />
                    渠道诊断表
                  </h3>
                  <div className="text-xs text-slate-500">{channel.title}</div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full table-fixed">
                    <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                      <tr>
                        {['诊断项', '当前判断', '说明'].map((item) => (
                          <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="text-sm text-slate-700">
                      {strategyRows.map((row) => (
                        <tr key={row[0]} className="border-b border-slate-100">
                          <td className="px-5 py-4 font-medium text-slate-900">{row[0]}</td>
                          <td className="px-5 py-4">{row[1]}</td>
                          <td className="px-5 py-4 leading-7">{row[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                  <h3 className="flex items-center text-lg font-semibold text-slate-900">
                    <MessageCircle className="mr-2 h-5 w-5 text-green-500" />
                    AI 词根拆解表
                  </h3>
                  <div className="text-xs text-slate-500">输入即更新</div>
                </div>
                <div className="border-b border-slate-100 px-6 py-4">
                  <textarea
                    rows={4}
                    value={aiAskInput}
                    onChange={(e) => setAiAskInput(e.target.value)}
                    placeholder="贴一段新文案，系统会自动拆出爆款词根。"
                    className="w-full resize-none rounded-[16px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-7 text-slate-700 outline-none"
                  />
                  <div className="mt-3 text-sm leading-7 text-slate-600">{aiRootSummary}</div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full table-fixed">
                    <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                      <tr>
                        {['维度', '命中词根', '状态'].map((item) => (
                          <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="text-sm text-slate-700">
                      {aiDimensionRows.map((row) => (
                        <tr key={row[0]} className="border-b border-slate-100">
                          <td className="px-5 py-4 font-medium text-slate-900">{row[0]}</td>
                          <td className="px-5 py-4">{row[1]}</td>
                          <td className="px-5 py-4">{row[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-white/80 bg-white/84 p-5 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center text-lg font-semibold text-slate-900">
                  <Filter className="mr-2 h-5 w-5 text-slate-500" />
                  朋友圈栏目效果复盘
                </h3>
                <div className="flex gap-2">
                  {(['周报解读', '数据明细表'] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveMomentsPanel(key)}
                      className={`rounded-full border px-3 py-1 text-sm ${
                        activeMomentsPanel === key ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>
              {activeMomentsPanel === '周报解读' ? (
                <div className="space-y-6">
                  <div className="overflow-x-auto rounded-[22px] border border-slate-100">
                    <table className="min-w-full table-fixed">
                      <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                        <tr>
                          {['指标', '值'].map((item) => (
                            <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="text-sm text-slate-700">
                        {weeklyReportCards.map(([label, value]) => (
                          <tr key={label} className="border-b border-slate-100">
                            <td className="px-5 py-4 font-medium text-slate-900">{label}</td>
                            <td className="px-5 py-4">{value}</td>
                          </tr>
                        ))}
                        <tr className="border-b border-slate-100">
                          <td className="px-5 py-4 font-medium text-slate-900">趋势判断</td>
                          <td className="px-5 py-4 text-red-500">↓ 15.5%</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                    <div className="rounded-[24px] border border-slate-100 bg-[linear-gradient(180deg,#fbfdff,#f5f8fd)] p-5">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="text-sm font-medium text-slate-900">朋友圈互动趋势</div>
                        <div className="text-sm text-slate-500">
                          <span className="text-red-500">↓ 15.5%</span>
                        </div>
                      </div>
                      <div className="h-56">
                        <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
                          {[20, 40, 60, 80].map((y) => (
                            <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="#e2e8f0" strokeDasharray="2 2" strokeWidth="0.6" />
                          ))}
                          <polyline
                            fill="none"
                            stroke="#3e73ff"
                            strokeWidth="2.4"
                            points={trendChartPoints}
                            vectorEffect="non-scaling-stroke"
                          />
                          {trendSeries.map(([label, value], index) => {
                            const x = (index / Math.max(trendSeries.length - 1, 1)) * 100;
                            const y = 100 - ((value - trendMin) / Math.max(trendMax - trendMin, 1)) * 100;
                            return (
                              <g key={`${label}-${value}`}>
                                <circle cx={x} cy={y} r="2.1" fill="#3e73ff" />
                                <text x={x} y="108" textAnchor="middle" fontSize="4" fill="#64748b">{label}</text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </div>

                    <div className="rounded-[24px] border border-slate-100 bg-[linear-gradient(180deg,#fbfdff,#f5f8fd)] p-5">
                      <div className="mb-4 text-sm font-medium text-slate-900">发布时间互动排行</div>
                      <div className="flex h-56 items-end justify-between gap-3">
                        {publishTimeChart.map((item, index) => (
                          <div key={item.label} className="flex flex-1 flex-col items-center gap-3">
                            <div className="text-xs font-medium text-slate-500">{Math.round(item.value)}</div>
                            <div className="flex h-40 w-full items-end">
                              <div
                                className={`w-full rounded-t-[14px] ${
                                  index === 0 ? 'bg-[linear-gradient(180deg,#3e73ff,#6aa4ff)]' : index === 1 ? 'bg-[linear-gradient(180deg,#14b8a6,#4ade80)]' : 'bg-[linear-gradient(180deg,#f59e0b,#f8bf5f)]'
                                }`}
                                style={{ height: `${Math.max((item.value / publishTimeMax) * 100, 10)}%` }}
                              />
                            </div>
                            <div className="text-xs text-slate-500">{item.label}</div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[24px] border border-slate-100 bg-[linear-gradient(180deg,#fbfdff,#f5f8fd)] p-5">
                      <div className="mb-4 text-sm font-medium text-slate-900">栏目类型占比</div>
                      <div className="flex h-56 flex-col items-center justify-center">
                        <div
                          className="relative h-40 w-40 rounded-full"
                          style={{
                            background: `conic-gradient(#3e73ff 0 ${interactivePercent}%, #22c1c3 ${interactivePercent}% 100%)`,
                          }}
                        >
                          <div className="absolute inset-[22%] rounded-full bg-white" />
                        </div>
                        <div className="mt-5 grid w-full grid-cols-2 gap-3 text-sm">
                          <div className="rounded-[16px] border border-slate-200 bg-white px-4 py-3">
                            <div className="text-xs text-slate-400">互动型内容</div>
                            <div className="mt-1 font-semibold text-slate-900">{contentTypeMix.interactive} 条 · {interactivePercent}%</div>
                          </div>
                          <div className="rounded-[16px] border border-slate-200 bg-white px-4 py-3">
                            <div className="text-xs text-slate-400">说明型内容</div>
                            <div className="mt-1 font-semibold text-slate-900">{contentTypeMix.informative} 条 · {100 - interactivePercent}%</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[24px] border border-slate-100 bg-slate-50/80 p-5">
                    <div className="text-sm font-medium text-slate-900">文字分析</div>
                    <div className="mt-3 text-sm leading-7 text-slate-600">{contentAnalysis.metric}</div>
                    <div className="mt-3 text-sm leading-7 text-slate-600">{contentAnalysis.reason}</div>
                    <div className="mt-4 space-y-3">
                      {contentAnalysis.columns.map((item, index) => (
                        <div key={index} className="rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-sm leading-7 text-slate-600">
                          <span className="font-medium text-slate-900">分析 {index + 1}：</span>
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                    <div className="overflow-x-auto rounded-[22px] border border-slate-100">
                      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                        <div className="text-sm font-medium text-slate-900">栏目平均互动数分析</div>
                        <div className="flex gap-2">
                          {(Object.keys(contentViews) as Array<keyof typeof contentViews>).map((key) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setActiveContentView(key)}
                              className={`rounded-full border px-3 py-1 text-xs ${
                                activeContentView === key ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600'
                              }`}
                            >
                              {key}
                            </button>
                          ))}
                        </div>
                      </div>
                      <table className="min-w-full table-fixed">
                        <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                          <tr>
                            {['栏目/时段', '表现', '动作建议'].map((item) => (
                              <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="text-sm text-slate-700">
                          {contentView.left.map(([label, value], index) => (
                            <tr key={label} className="border-b border-slate-100">
                              <td className="px-5 py-4 font-medium text-slate-900">{label}</td>
                              <td className="px-5 py-4">{value}</td>
                              <td className="px-5 py-4">{contentView.right[index]?.[1] || '继续观察'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="overflow-hidden rounded-[22px] border border-slate-100 bg-white">
                      <div className="border-b border-slate-100 px-5 py-4">
                        <div className="text-sm font-medium text-slate-900">朋友圈互动排行榜</div>
                        <div className="mt-1 text-xs text-slate-500">按单条互动数排序，柱状越长代表互动越高</div>
                      </div>
                      <div className="space-y-4 px-5 py-5">
                        {momentsInteractionRanking.map((item, index) => (
                          <div key={`${item.title}-${item.value}`} className="grid grid-cols-[56px_1fr_84px] items-center gap-4">
                            <div className="text-sm font-semibold text-slate-500">TOP {index + 1}</div>
                            <div>
                              <div className="mb-2 flex items-center justify-between gap-3">
                                <div className="truncate text-sm font-medium text-slate-900">{item.title}</div>
                                <div className="text-xs text-slate-500">{item.keywords}</div>
                              </div>
                              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full ${
                                    index === 0
                                      ? 'bg-[linear-gradient(90deg,#3e73ff,#68a7ff)]'
                                      : index === 1
                                        ? 'bg-[linear-gradient(90deg,#14b8a6,#59d4c8)]'
                                        : index === 2
                                          ? 'bg-[linear-gradient(90deg,#f59e0b,#f8bf5f)]'
                                          : 'bg-[linear-gradient(90deg,#94a3b8,#cbd5e1)]'
                                  }`}
                                  style={{ width: `${Math.max((item.value / rankingMax) * 100, 6)}%` }}
                                />
                              </div>
                            </div>
                            <div className="text-right text-sm font-semibold text-slate-900">{item.value}</div>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-slate-100 bg-slate-50/80 px-5 py-4">
                        <div className="text-sm font-medium text-slate-900">文字分析</div>
                        <div className="mt-2 text-sm leading-7 text-slate-600">{contentAnalysis.metric}</div>
                        <div className="mt-3 text-sm leading-7 text-slate-600">{contentAnalysis.reason}</div>
                        <div className="mt-4 space-y-3">
                          {contentAnalysis.columns.map((item, index) => (
                            <div key={index} className="rounded-[14px] border border-slate-200 bg-white px-4 py-3 text-sm leading-7 text-slate-600">
                              <span className="font-medium text-slate-900">分析 {index + 1}：</span>
                              {item}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-[22px] border border-slate-100 bg-slate-50/80 p-4">
                    <div className="text-sm font-medium text-slate-900">企微内容周数据统计表（10.24 - 10.30）</div>
                    <div className="mt-3 text-xs text-slate-500">朋友圈内容发布后，T+1 自动回流到这里。</div>
                  </div>

                  <div className="overflow-hidden rounded-[24px] border border-slate-100 bg-white">
                    <div className="grid grid-cols-[0.9fr_0.7fr_1.2fr_0.9fr_1.2fr_1.2fr] bg-slate-50 text-xs font-medium text-slate-500">
                      {['日期', '发布时间', '栏目 & 内容', '单条总互动数', '爆款词根', 'T+1 数据判断'].map((item) => (
                        <div key={item} className="border-r border-slate-200 px-4 py-3 last:border-r-0">{item}</div>
                      ))}
                    </div>
                    {[...generatedRows, ...momentsTableRows].map((row, index) => (
                      <div
                        key={`${row[0]}-${row[1]}-${row[2]}`}
                        className={`grid grid-cols-[0.9fr_0.7fr_1.2fr_0.9fr_1.2fr_1.2fr] text-sm ${index ? 'border-t border-slate-200' : ''}`}
                      >
                        {row.map((cell, cellIndex) => (
                          <div key={`${cell}-${cellIndex}`} className="border-r border-slate-200 px-4 py-4 text-slate-700 last:border-r-0">
                            {cell}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div className="rounded-[20px] border border-blue-100 bg-blue-50 p-4">
                      <div className="text-sm font-medium text-blue-700">结论 1</div>
                      <div className="mt-2 text-sm leading-7 text-slate-700">15:00 的互动能力远高于 10:30 与 21:00，尤其适合放互动栏目，不适合浪费在弱权益信息上。</div>
                    </div>
                    <div className="rounded-[20px] border border-green-100 bg-green-50 p-4">
                      <div className="text-sm font-medium text-green-700">表格读出来的结论 2</div>
                      <div className="mt-2 text-sm leading-7 text-slate-700">真正拉高互动的是“找不同 / 测一测 / 猜谜语”这种机制，不只是单纯发内容。</div>
                    </div>
                    <div className="rounded-[20px] border border-amber-100 bg-amber-50 p-4">
                      <div className="text-sm font-medium text-amber-700">表格读出来的结论 3</div>
                      <div className="mt-2 text-sm leading-7 text-slate-700">
                        {momentsHistory.length
                          ? '新生成内容会在 T+1 自动同步回流，方便判断哪些内容值得继续放大。'
                          : '权益分享类栏目已经出现疲劳，后续要么重做玩法，要么减少占比，不适合作为主推栏目。'}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
      </div>
    </div>
  );
};

const TrackingApp = () => (
  <div className="p-6 bg-gray-50 h-full overflow-y-auto">
    <div className="max-w-4xl mx-auto bg-white rounded-xl p-8 shadow-sm border border-gray-100">
      <div className="border-b border-gray-100 pb-4 mb-6">
        <h3 className="text-xl font-medium text-gray-900 mb-2">经验沉淀流程</h3>
      </div>
      <div className="space-y-5">
        {[
          ['1', '识别高频问题', '系统自动标记近 72 小时重复问题、投诉问题和高转化问题。'],
          ['2', '回收对话结果', '记录是否解决、是否满意、是否转人工、是否投诉。'],
          ['3', '沉淀可复用经验', '优秀回复进入话术库，失败回复生成优化建议。'],
          ['4', '同步到内容工厂', '把客户真实问题反哺到朋友圈文案、FAQ 和商品对比素材。'],
        ].map(([step, title, desc]) => (
          <div key={step} className="flex items-start rounded-xl border border-gray-100 bg-gray-50 p-5">
            <div className="mr-4 flex h-9 w-9 items-center justify-center rounded-full bg-blue-500 text-sm font-semibold text-white">{step}</div>
            <div>
              <div className="font-semibold text-gray-900">{title}</div>
              <div className="mt-1 text-sm leading-7 text-gray-600">{desc}</div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-10 flex justify-center">
        <button className="px-8 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors shadow-sm">
          查看完整沉淀报告
        </button>
      </div>
    </div>
  </div>
);

const KnowledgeApp = () => {
  const strategyMap = {
    小程序: {
      issue: '跳转路径过长',
      rule: '优先优化入口层级，把品牌速递 / 求助圈 / 搜一搜流量拆分追踪。',
    },
    公众号: {
      issue: '停推 + 菜单素材弱',
      rule: '菜单重组为营销活动 / 小程序 / 工具栏；新客推教育内容，老客推福利与热点。',
    },
    企业微信: {
      issue: '朋友圈互动与 1v1 关怀下降',
      rule: '先引流到企微做 2-3 个月教育，再给礼品，不直接短促成交。',
    },
  } as const;
  const [documents, setDocuments] = useState([
    {
      id: 'kb-1',
      name: '品牌口吻规范.pdf',
      type: 'PDF',
      status: '已解析',
      category: '品牌记忆',
      updatedAt: '今天 10:32',
      enabled: true,
      summary: '主理人口吻、禁用词、评论区承接方式。',
      content: '常用语气：像真实主理人发布，不要太像客服或广告号。\n禁用词：全网最低、绝对不会错、闭眼入。\n高转化结构：先场景，再利益点，最后评论区互动钩子。\n视觉偏好：真人图优先，少用纯参数海报。',
    },
    {
      id: 'kb-2',
      name: '发货与售后规则.xlsx',
      type: 'Excel',
      status: '已解析',
      category: '客服规则',
      updatedAt: '今天 09:18',
      enabled: true,
      summary: '发货承诺、优先仓规则、售后边界、风险措辞。',
      content: '18:00 前付款当天出库，江浙沪多数城市次日达。\n加急订单自动匹配优先仓。\n售后先给确定性，再同步流程，避免直接甩规则。\n禁止使用模糊承诺型话术。',
    },
    {
      id: 'kb-3',
      name: '朋友圈高转化公式.docx',
      type: 'Word',
      status: '待复核',
      category: '内容公式',
      updatedAt: '昨天 21:06',
      enabled: false,
      summary: '提问式、场景式、对比式文案结构。',
      content: '提问 + 分析 + 解决\n场景共鸣 + 激发需求\n产品介绍 + 对比法\n信任状 + 用户好评',
    },
  ]);
  const [activeDocId, setActiveDocId] = useState('kb-1');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [editingSummary, setEditingSummary] = useState('');
  const [editingContent, setEditingContent] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const [activeStrategy, setActiveStrategy] = useState<keyof typeof strategyMap>('企业微信');
  const [activeFormula, setActiveFormula] = useState(copyFormulaLibrary[0].structure);
  const activeDoc = documents.find((item) => item.id === activeDocId) ?? documents[0];
  const activeFormulaMeta = copyFormulaLibrary.find((item) => item.structure === activeFormula) ?? copyFormulaLibrary[0];
  const filteredDocs = documents.filter((item) =>
    [item.name, item.category, item.summary].join(' ').toLowerCase().includes(searchKeyword.toLowerCase())
  );

  useEffect(() => {
    if (!activeDoc) return;
    setEditingSummary(activeDoc.summary);
    setEditingContent(activeDoc.content);
    setIsDirty(false);
  }, [activeDocId]);

  const handleDocUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []) as File[];
    if (!files.length) return;

    const newDocs = files.map((file, index) => {
      const extension = file.name.split('.').pop()?.toUpperCase() || 'FILE';
      return {
        id: `kb-upload-${Date.now()}-${index}`,
        name: file.name,
        type: extension,
        status: '解析中',
        category: extension === 'XLSX' || extension === 'CSV' ? '表格规则' : extension === 'PDF' ? '品牌记忆' : '通用文档',
        updatedAt: '刚刚',
        enabled: false,
        summary: `${file.name} 已上传，等待解析。`,
        content: `文件名：${file.name}\n状态：解析中\n\n你可以在解析完成后继续补充摘要、规则和启用范围。`,
      };
    });

    setDocuments((prev) => [...newDocs, ...prev]);
    setActiveDocId(newDocs[0].id);
    event.target.value = '';

    window.setTimeout(() => {
      setDocuments((prev) =>
        prev.map((doc) =>
          newDocs.some((item) => item.id === doc.id)
            ? {
                ...doc,
                status: '已解析',
                enabled: true,
                updatedAt: '刚刚',
                summary: `${doc.name} 已完成首轮解析，可继续编辑和启用。`,
                content: `${doc.content}\n\nAI 首轮抽取：\n- 核心规则 1\n- 核心规则 2\n- 可复用片段 3`,
              }
            : doc
        )
      );
    }, 1200);
  };

  const handleSaveDoc = () => {
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === activeDocId
          ? {
              ...doc,
              summary: editingSummary,
              content: editingContent,
              updatedAt: '刚刚',
            }
          : doc
      )
    );
    setIsDirty(false);
  };

  const toggleDocEnabled = () => {
    setDocuments((prev) =>
      prev.map((doc) =>
        doc.id === activeDocId
          ? {
              ...doc,
              enabled: !doc.enabled,
              updatedAt: '刚刚',
            }
          : doc
      )
    );
  };

  return (
    <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
      <div className="w-full space-y-5">
        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 inline-flex rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-emerald-700">
                Knowledge Base
              </div>
              <h3 className="flex items-center text-lg font-semibold text-slate-900">
                <BookOpen className="mr-2 h-5 w-5 text-emerald-500" />
                知识库
              </h3>
              <p className="mt-2 text-sm text-slate-500">统一维护品牌记忆、客服规则和内容公式，支持上传、检索、编辑和启停调用。</p>
            </div>
            <label className="cursor-pointer rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 transition hover:border-emerald-300 hover:bg-emerald-100">
              上传文件
              <input type="file" multiple className="hidden" onChange={handleDocUpload} />
            </label>
          </div>
          <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
            {[
              ['文档数', `${documents.length}`],
              ['已启用', `${documents.filter((item) => item.enabled).length}`],
              ['待复核', `${documents.filter((item) => item.status === '待复核').length}`],
              ['解析中', `${documents.filter((item) => item.status === '解析中').length}`],
            ].map(([title, value]) => (
              <div key={title} className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-5">
                <div className="text-xs font-medium text-slate-500">{title}</div>
                <div className="mt-3 text-3xl font-semibold text-slate-900">{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-[0.78fr_1.22fr]">
            <div className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-4 rounded-[16px] border border-slate-200 bg-white px-4 py-3">
                <input
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="搜索文档、分类、摘要"
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
              <div className="space-y-3">
                {filteredDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setActiveDocId(doc.id)}
                    className={`block w-full rounded-[18px] border px-4 py-4 text-left transition ${
                      activeDocId === doc.id ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium text-slate-900">{doc.name}</div>
                      <span className={`rounded-full px-2.5 py-1 text-xs ${doc.enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {doc.enabled ? '已启用' : '未启用'}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                      <span>{doc.type}</span>
                      <span>{doc.category}</span>
                      <span>{doc.status}</span>
                    </div>
                    <div className="mt-2 text-sm leading-6 text-slate-600">{doc.summary}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="text-base font-semibold text-slate-900">{activeDoc?.name}</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={toggleDocEnabled}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${
                      activeDoc?.enabled ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {activeDoc?.enabled ? '停用' : '启用'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveDoc}
                    disabled={!isDirty}
                    className="rounded-full bg-emerald-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
                  >
                    保存
                  </button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  ['类型', activeDoc?.type || '-'],
                  ['分类', activeDoc?.category || '-'],
                  ['状态', activeDoc?.status || '-'],
                  ['更新时间', activeDoc?.updatedAt || '-'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-[16px] border border-slate-200 bg-white px-4 py-3">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="mt-1 text-sm font-medium text-slate-900">{value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-[18px] border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">摘要</div>
                <textarea
                  rows={3}
                  value={editingSummary}
                  onChange={(e) => {
                    setEditingSummary(e.target.value);
                    setIsDirty(true);
                  }}
                  className="mt-2 w-full resize-none rounded-[14px] border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-700 outline-none"
                />
              </div>
              <div className="mt-4 rounded-[18px] border border-slate-200 bg-white p-4">
                <div className="text-xs text-slate-500">正文 / 规则</div>
                <textarea
                  rows={16}
                  value={editingContent}
                  onChange={(e) => {
                    setEditingContent(e.target.value);
                    setIsDirty(true);
                  }}
                  className="mt-2 w-full resize-none rounded-[14px] border border-slate-200 bg-slate-50 px-3 py-3 text-sm leading-7 text-slate-700 outline-none"
                />
              </div>
              <div className="mt-4 overflow-hidden rounded-[18px] border border-slate-200">
                <table className="min-w-full table-fixed">
                  <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                    <tr>
                      {['可被调用', '来源', '最近更新'].map((item) => (
                        <th key={item} className="border-b border-slate-100 px-4 py-3">{item}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-sm text-slate-700">
                    <tr>
                      <td className="px-4 py-4">{activeDoc?.enabled ? 'AI 回复 / 内容创作 / 风险校验' : '未启用'}</td>
                      <td className="px-4 py-4">{activeDoc?.name || '-'}</td>
                      <td className="px-4 py-4">{activeDoc?.updatedAt || '-'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
            <div className="border-b border-slate-100 px-6 py-4">
              <h4 className="flex items-center text-lg font-semibold text-slate-900">
                <Settings className="mr-2 h-5 w-5 text-slate-500" />
                策略规则
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-[0.8fr_1.2fr]">
              <div className="space-y-3">
                {(Object.keys(strategyMap) as Array<keyof typeof strategyMap>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveStrategy(key)}
                    className={`block w-full rounded-[18px] border px-4 py-4 text-left transition ${
                      activeStrategy === key ? 'border-blue-200 bg-blue-50/70' : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-medium text-slate-900">{key}</div>
                    <div className="mt-1 text-sm text-slate-600">{strategyMap[key].issue}</div>
                  </button>
                ))}
              </div>
              <div className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-5">
                <div className="text-base font-semibold text-slate-900">{activeStrategy}</div>
                <div className="mt-3 text-sm leading-7 text-slate-600">{strategyMap[activeStrategy].issue}</div>
                <div className="mt-4 rounded-[16px] border border-blue-100 bg-blue-50 px-4 py-4 text-sm leading-7 text-blue-800">
                  {strategyMap[activeStrategy].rule}
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
            <div className="border-b border-slate-100 px-6 py-4">
              <h4 className="flex items-center text-lg font-semibold text-slate-900">
                <ImageIcon className="mr-2 h-5 w-5 text-purple-500" />
                品牌记忆
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-6 p-5 xl:grid-cols-[0.9fr_1.1fr]">
              <img src={brandEditorial} alt="品牌记忆示例" className="h-72 w-full rounded-[20px] border border-slate-200 object-cover" />
              <div className="space-y-3">
                {[
                  '常用语气：像真实主理人发布，不要太像客服或广告号',
                  '禁用词：全网最低、绝对不会错、闭眼入',
                  '高转化结构：先场景，再利益点，最后评论区互动钩子',
                  '视觉偏好：真人图优先，少用纯参数海报',
                ].map((item) => (
                  <div key={item} className="rounded-[18px] border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-700">{item}</div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="border-b border-slate-100 px-6 py-4">
            <h4 className="flex items-center text-lg font-semibold text-slate-900">
              <FileText className="mr-2 h-5 w-5 text-purple-500" />
              文案公式资产
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-[0.78fr_1.22fr]">
            <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
              {copyFormulaLibrary.map((item) => (
                <button
                  key={item.structure}
                  type="button"
                  onClick={() => setActiveFormula(item.structure)}
                  className={`block w-full rounded-[18px] border px-4 py-4 text-left transition ${
                    activeFormula === item.structure ? 'border-purple-200 bg-purple-50/70' : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-medium text-slate-900">{item.structure}</div>
                  <div className="mt-1 text-sm text-slate-600">{item.scene}</div>
                </button>
              ))}
            </div>
            <div className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-5">
              <div className="text-base font-semibold text-slate-900">{activeFormulaMeta.structure}</div>
              <div className="mt-3 rounded-[18px] border border-slate-200 bg-white px-4 py-4 text-sm leading-7 text-slate-700">
                {activeFormulaMeta.example}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  ['适用位置', '朋友圈创作 / 客服话术'],
                  ['调用方式', '结构模板 / 提示词前缀'],
                  ['最近表现', '提问式和对比式转化更高'],
                  ['当前状态', '已启用'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-[16px] border border-slate-200 bg-white px-4 py-3">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="mt-1 text-sm font-medium text-slate-900">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TagsApp = () => (
  <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
    <div className="w-full space-y-5">
      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-indigo-700">
              Tag Management
            </div>
            <h3 className="flex items-center text-lg font-semibold text-slate-900">
              <Tag className="mr-2 h-5 w-5 text-indigo-500" />
              标签管理
            </h3>
            <p className="mt-2 text-sm text-slate-500">按标签规模、自动规则和样本池统一管理客户分层，方便后续触达和策略联动。</p>
          </div>
          <button className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100">
            新增自动规则
          </button>
        </div>

        <div className="grid gap-4 p-5 md:grid-cols-3">
          {[
            ['高频发货咨询', '268 人', '近 3 天反复询问出库和物流时效'],
            ['尺码敏感客户', '193 人', '容易转人工，适合优先推真人试穿图'],
            ['高意向未成交', '76 人', '浏览商品多次，缺少最后一锤定音'],
          ].map(([title, count, desc]) => (
            <div key={title} className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-base font-semibold text-slate-900">{title}</div>
                <span className="rounded-full bg-indigo-100 px-2.5 py-1 text-xs text-indigo-700">{count}</span>
              </div>
              <div className="mt-3 text-sm leading-7 text-slate-600">{desc}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="border-b border-slate-100 px-6 py-4">
            <h4 className="flex items-center text-lg font-semibold text-slate-900">
              <Settings className="mr-2 h-5 w-5 text-slate-500" />
              标签规则演示
            </h4>
          </div>
          <div className="overflow-x-auto p-5">
            <table className="min-w-full table-fixed overflow-hidden rounded-[18px] border border-slate-200">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                <tr>
                  {['规则编号', '触发条件', '自动动作'].map((item) => (
                    <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm text-slate-700">
                {[
                  ['R-01', '用户 48 小时内连续两次询问发货', '自动打上“发货敏感”标签'],
                  ['R-02', '客户浏览 3 个以上 SKU 且未下单', '自动打上“高意向未成交”标签'],
                  ['R-03', '出现投诉关键词', '自动打上“风险跟进”并提醒人工接入'],
                ].map((row) => (
                  <tr key={row[0]} className="border-b border-slate-100">
                    {row.map((item, index) => (
                      <td key={`${row[0]}-${index}`} className={`px-5 py-4 ${index === 0 ? 'font-medium text-slate-900' : ''}`}>{item}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="border-b border-slate-100 px-6 py-4">
            <h4 className="flex items-center text-lg font-semibold text-slate-900">
              <Users className="mr-2 h-5 w-5 text-blue-500" />
              客户样本池
            </h4>
          </div>
          <div className="overflow-x-auto p-5">
            <table className="min-w-full table-fixed overflow-hidden rounded-[18px] border border-slate-200">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                <tr>
                  {['客户', '标签', '样本说明'].map((item) => (
                    <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm text-slate-700">
                {[
                  ['陈女士', '高频发货咨询', '最近 48 小时问过 3 次发货问题，建议优先推送物流承诺卡片。'],
                  ['Lily', '尺码敏感客户', '已浏览 2 次试穿图，适合推“同身材案例”私聊话术。'],
                  ['赵先生', '高意向未成交', '比较过 3 个 SKU，但还未下单，建议活动日重点跟进。'],
                  ['王小姐', '品牌种草客群', '朋友圈互动高，适合先种草内容再承接到客服。'],
                ].map((row) => (
                  <tr key={row[0]} className="border-b border-slate-100">
                    <td className="px-5 py-4 font-medium text-slate-900">{row[0]}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">{row[1]}</span>
                    </td>
                    <td className="px-5 py-4 leading-7">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const DesignApp = () => {
  const [template, setTemplate] = useState('生活感九宫格');
  const templateImages: Record<string, string> = {
    '生活感九宫格': clothingFlatlay,
    '高端商品卡': fashionModel,
    '活动促销长图': campaignShot,
  };
  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-medium text-gray-900 mb-4">图片设计</h3>
          <div className="grid grid-cols-1 xl:grid-cols-[0.95fr_1.05fr] gap-6">
            <div className="space-y-4">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm font-medium text-gray-700 mb-2">模板</div>
                <div className="flex flex-wrap gap-2">
                  {['生活感九宫格', '高端商品卡', '活动促销长图'].map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setTemplate(item)}
                      className={`rounded-full border px-3 py-1 text-sm ${template === item ? 'border-purple-300 bg-purple-50 text-purple-700' : 'border-gray-200 bg-white text-gray-600'}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm font-medium text-gray-700 mb-2">要点</div>
                <div className="space-y-2 text-sm text-gray-600">
                  <div>真人上身</div>
                  <div>卖点前置</div>
                  <div>标题精简</div>
                </div>
              </div>
            </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm font-medium text-gray-700">{template}</div>
                  <button className="rounded-lg bg-purple-500 px-4 py-2 text-sm font-medium text-white hover:bg-purple-600">生成图片方案</button>
                </div>
                <img src={templateImages[template]} alt={template} className="w-full rounded-xl border border-gray-200 object-cover" />
                <div className="mt-4 grid grid-cols-3 gap-3">
                {[brandEditorial, rackDisplay, campaignPortrait].map((src, index) => (
                  <img key={index} src={src} alt={`素材 ${index + 1}`} className="aspect-square w-full rounded-xl object-cover border border-gray-200" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const EventApp = () => {
  const goalPlans = {
    '拉新 + 企微沉淀': {
      purpose: '把公众号与小程序流量承接到企微，后续做 2-3 个月品牌教育',
      theme: '春季上新互动周',
      budget: '¥30,000',
      timeRange: '4.01 - 4.07',
      channels: '小程序 / 公众号 / 企业微信 / 朋友圈',
      schedule: [
        ['预热期', '公众号预告 + 朋友圈互动找不同', '目标：提高活动启动量'],
        ['爆发期', '用有奖互动 + 评论引导，把流量导到企微', '目标：提高参与率与企微添加率'],
        ['承接期', '企微对新增用户分层教育，新客教育、老客福利', '目标：提高转化好友人数'],
      ],
      metrics: ['16,200', '24.8%', '1.12', '314'],
    },
    '老客激活 + 复购': {
      purpose: '激活沉默老客，对高价值老客推权益和新品种草',
      theme: '老客唤醒复购周',
      budget: '¥22,000',
      timeRange: '4.08 - 4.14',
      channels: '企业微信 / 朋友圈 / 社群',
      schedule: [
        ['预热期', '按老客标签推专属权益预告', '目标：提升活动启动量'],
        ['爆发期', '朋友圈做用户好评 + 限时权益', '目标：提高参与率与复购咨询'],
        ['承接期', '企微 1v1 追单，补发商品卡与复购理由', '目标：提高复购转化'],
      ],
      metrics: ['11,400', '19.6%', '0.86', '228'],
    },
    '新品冷启动': {
      purpose: '让新品快速获得首波互动和首批高意向种子用户',
      theme: '新品冷启动实验周',
      budget: '¥26,000',
      timeRange: '4.15 - 4.21',
      channels: '小程序 / 公众号 / 朋友圈 / 企业微信',
      schedule: [
        ['预热期', '内容社区预埋话题 + 朋友圈种草', '目标：提高活动启动量'],
        ['爆发期', '小互动 + 产品对比 + 评论领图', '目标：拉高互动和私聊承接'],
        ['承接期', '私聊自动推 SKU 认知卡与试穿图', '目标：提高转化好友人数'],
      ],
      metrics: ['13,800', '27.2%', '1.04', '267'],
    },
  } as const;
  const channelRows = {
    小程序: ['小程序渠道', '6,400', '22.1%', '1,286', '0.93', '318', '18.5%'],
    公众号: ['公众号渠道', '5,100', '17.4%', '954', '0.81', '267', '29.2%'],
    企业微信: ['企业微信渠道', '4,700', '33.8%', '975', '1.46', '320', '52.6%'],
  } as const;
  const [activeGoal, setActiveGoal] = useState<keyof typeof goalPlans>('拉新 + 企微沉淀');
  const [activeChannelMetric, setActiveChannelMetric] = useState<keyof typeof channelRows>('企业微信');
  const [formValues, setFormValues] = useState({
    goal: '拉新 + 企微沉淀' as keyof typeof goalPlans,
    purpose: goalPlans['拉新 + 企微沉淀'].purpose,
    timeRange: goalPlans['拉新 + 企微沉淀'].timeRange,
    channels: goalPlans['拉新 + 企微沉淀'].channels,
    theme: goalPlans['拉新 + 企微沉淀'].theme,
    budget: goalPlans['拉新 + 企微沉淀'].budget,
  });
  const [generatedPlan, setGeneratedPlan] = useState({
    ...goalPlans['拉新 + 企微沉淀'],
    goal: '拉新 + 企微沉淀',
  });
  const [reviewPhase, setReviewPhase] = useState<'活动中' | '活动结束'>('活动中');

  useEffect(() => {
    const preset = goalPlans[activeGoal];
    setFormValues({
      goal: activeGoal,
      purpose: preset.purpose,
      timeRange: preset.timeRange,
      channels: preset.channels,
      theme: preset.theme,
      budget: preset.budget,
    });
  }, [activeGoal]);

  const buildPlanFromForm = () => {
    const stageOne = formValues.goal.includes('拉新')
      ? '先用互动栏目把更多人拉进来，放大活动启动量。'
      : formValues.goal.includes('复购')
        ? '先按老客标签分层触达，把沉默用户重新拉回活动池。'
        : '先让新品获得足够曝光和评论，形成第一波认知。';
    const stageTwo = formValues.goal.includes('企微')
      ? '中段重点把评论、点击和私聊承接到企微，提升企微添加率。'
      : formValues.goal.includes('复购')
        ? '中段用限时权益和真实反馈拉高参与率与成交咨询。'
        : '中段用对比型内容和评论领图，放大高意向咨询。';
    const stageThree = formValues.goal.includes('新品')
      ? '后段集中沉淀首批问答、试穿和异议处理话术。'
      : '后段围绕高意向人群追单，并沉淀可复用承接动作。';

    return {
      goal: formValues.goal,
      purpose: formValues.purpose,
      theme: formValues.theme,
      budget: formValues.budget,
      timeRange: formValues.timeRange,
      channels: formValues.channels,
      schedule: [
        ['预热期', `${formValues.theme} 预热内容上线，${stageOne}`, '目标：提高活动启动量'],
        ['爆发期', `围绕 ${formValues.channels} 联动推送，${stageTwo}`, '目标：提高参与率与企微添加率'],
        ['承接期', `围绕 ${formValues.purpose} 做追单承接，${stageThree}`, '目标：提高转化好友人数'],
      ] as const,
      metrics:
        formValues.goal === '拉新 + 企微沉淀'
          ? ['16,200', '24.8%', '1.12', '314']
          : formValues.goal === '老客激活 + 复购'
            ? ['11,400', '19.6%', '0.86', '228']
            : ['13,800', '27.2%', '1.04', '267'],
    };
  };

  const generatedReviewMetrics =
    generatedPlan.goal === '拉新 + 企微沉淀'
      ? {
          startup: reviewPhase === '活动中' ? '12,800' : '16,200',
          participation: reviewPhase === '活动中' ? '21.2%' : '24.8%',
          initialUsers: reviewPhase === '活动中' ? '2,480' : '3,215',
          kValue: reviewPhase === '活动中' ? '0.96' : '1.12',
          newFans: reviewPhase === '活动中' ? '612' : '905',
          wecomRate: reviewPhase === '活动中' ? '27.6%' : '34.7%',
          summary: '活动前半程启动量和互动都在拉升，后半程企微承接开始起作用，K 值过 1 后裂变效率明显改善。',
          issues: '公众号评论参与度仍然偏弱，说明“说明型内容”占比偏高；企业微信承接效率高，但小程序入口层级仍偏深。',
          advice: '下一轮保持互动型开场，减少纯权益说明；把企微承接页提前，并把高互动评论词沉淀成客服追单话术。',
        }
      : generatedPlan.goal === '老客激活 + 复购'
        ? {
            startup: reviewPhase === '活动中' ? '9,200' : '11,400',
            participation: reviewPhase === '活动中' ? '16.4%' : '19.6%',
            initialUsers: reviewPhase === '活动中' ? '1,840' : '2,246',
            kValue: reviewPhase === '活动中' ? '0.74' : '0.86',
            newFans: reviewPhase === '活动中' ? '166' : '228',
            wecomRate: reviewPhase === '活动中' ? '38.1%' : '44.2%',
            summary: '老客对权益和真实反馈内容更敏感，企微 1v1 承接提升了复购咨询质量，但裂变能力一般。',
            issues: '启动量不足，说明预热覆盖不够广；强促销内容会带来点击，但未必带来高质量互动。',
            advice: '下一轮先扩大老客分层覆盖，再把强权益内容与真实买家反馈组合投放，减少单独发券式内容。',
          }
        : {
            startup: reviewPhase === '活动中' ? '10,600' : '13,800',
            participation: reviewPhase === '活动中' ? '23.4%' : '27.2%',
            initialUsers: reviewPhase === '活动中' ? '2,140' : '2,786',
            kValue: reviewPhase === '活动中' ? '0.88' : '1.04',
            newFans: reviewPhase === '活动中' ? '204' : '267',
            wecomRate: reviewPhase === '活动中' ? '29.3%' : '36.5%',
            summary: '新品冷启动更依赖评论互动和对比讨论，活动后半程围绕 SKU 的问答和试穿图开始抬高承接效率。',
            issues: '新品认知前置不够时，用户容易只看图不咨询；首波素材缺少足够多的上身差异展示。',
            advice: '下一轮把新品差异点前置，并在评论区预埋“适合谁 / 怎么选 / 和旧款有什么区别”的互动引导。',
          };
  const reviewTrendCards = [
    {
      title: '活动启动量',
      unit: '',
      current: generatedReviewMetrics.startup,
      direction: 'up' as const,
      delta: generatedPlan.goal === '老客激活 + 复购' ? '+23.9%' : generatedPlan.goal === '新品冷启动' ? '+30.2%' : '+26.6%',
      series:
        generatedPlan.goal === '老客激活 + 复购'
          ? [8400, 8800, 9200, 9800, 10600, 11400]
          : generatedPlan.goal === '新品冷启动'
            ? [9200, 9700, 10600, 11800, 12700, 13800]
            : [10200, 11100, 12800, 14100, 15200, 16200],
    },
    {
      title: '活动参与率',
      unit: '%',
      current: generatedReviewMetrics.participation,
      direction: 'up' as const,
      delta: generatedPlan.goal === '老客激活 + 复购' ? '+3.2pt' : generatedPlan.goal === '新品冷启动' ? '+3.8pt' : '+3.6pt',
      series:
        generatedPlan.goal === '老客激活 + 复购'
          ? [14.8, 15.3, 16.4, 17.2, 18.6, 19.6]
          : generatedPlan.goal === '新品冷启动'
            ? [19.4, 21.1, 23.4, 24.3, 26.1, 27.2]
            : [18.1, 19.4, 21.2, 22.5, 23.7, 24.8],
    },
    {
      title: '初始参与人数',
      unit: '',
      current: generatedReviewMetrics.initialUsers,
      direction: 'up' as const,
      delta: generatedPlan.goal === '老客激活 + 复购' ? '+22.1%' : generatedPlan.goal === '新品冷启动' ? '+30.2%' : '+29.6%',
      series:
        generatedPlan.goal === '老客激活 + 复购'
          ? [1540, 1680, 1840, 1960, 2110, 2246]
          : generatedPlan.goal === '新品冷启动'
            ? [1680, 1820, 2140, 2360, 2550, 2786]
            : [1910, 2140, 2480, 2710, 2940, 3215],
    },
    {
      title: 'K 值',
      unit: '',
      current: generatedReviewMetrics.kValue,
      direction: 'up' as const,
      delta: generatedPlan.goal === '老客激活 + 复购' ? '+0.12' : generatedPlan.goal === '新品冷启动' ? '+0.16' : '+0.16',
      series:
        generatedPlan.goal === '老客激活 + 复购'
          ? [0.62, 0.68, 0.74, 0.78, 0.82, 0.86]
          : generatedPlan.goal === '新品冷启动'
            ? [0.71, 0.79, 0.88, 0.93, 0.99, 1.04]
            : [0.78, 0.86, 0.96, 1.01, 1.07, 1.12],
    },
    {
      title: '拉新粉丝',
      unit: '',
      current: generatedReviewMetrics.newFans,
      direction: 'up' as const,
      delta: generatedPlan.goal === '老客激活 + 复购' ? '+37.3%' : generatedPlan.goal === '新品冷启动' ? '+30.9%' : '+47.9%',
      series:
        generatedPlan.goal === '老客激活 + 复购'
          ? [122, 145, 166, 189, 208, 228]
          : generatedPlan.goal === '新品冷启动'
            ? [156, 178, 204, 226, 241, 267]
            : [418, 516, 612, 708, 812, 905],
    },
    {
      title: '企微添加率',
      unit: '%',
      current: generatedReviewMetrics.wecomRate,
      direction: 'up' as const,
      delta: generatedPlan.goal === '老客激活 + 复购' ? '+6.1pt' : generatedPlan.goal === '新品冷启动' ? '+7.2pt' : '+7.1pt',
      series:
        generatedPlan.goal === '老客激活 + 复购'
          ? [31.6, 34.2, 38.1, 40.5, 42.8, 44.2]
          : generatedPlan.goal === '新品冷启动'
            ? [24.4, 26.7, 29.3, 31.8, 34.1, 36.5]
            : [22.4, 24.6, 27.6, 30.5, 32.4, 34.7],
    },
  ];
  const renderSparkline = (series: number[]) => {
    const width = 180;
    const height = 56;
    const max = Math.max(...series);
    const min = Math.min(...series);
    const range = max - min || 1;
    const points = series
      .map((value, index) => {
        const x = (index / (series.length - 1 || 1)) * width;
        const y = height - ((value - min) / range) * (height - 10) - 5;
        return `${x},${y}`;
      })
      .join(' ');
    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="h-14 w-full">
        <polyline
          fill="none"
          stroke="rgb(59 130 246)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
        {series.map((value, index) => {
          const x = (index / (series.length - 1 || 1)) * width;
          const y = height - ((value - min) / range) * (height - 10) - 5;
          return <circle key={`${value}-${index}`} cx={x} cy={y} r="3.2" fill="rgb(59 130 246)" />;
        })}
      </svg>
    );
  };

  return (
    <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
      <div className="w-full space-y-5">
        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-700">
                Campaign Planning
              </div>
              <h3 className="flex items-center text-lg font-semibold text-slate-900">
                <Calendar className="mr-2 h-5 w-5 text-blue-500" />
                活动策划
              </h3>
              <p className="mt-2 text-sm text-slate-500">统一活动目标、渠道节奏、联动规则和复盘指标，先出策略，再看数据承接。</p>
            </div>
            <button
              type="button"
              onClick={() => setGeneratedPlan(buildPlanFromForm())}
              className="rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition hover:border-blue-300 hover:bg-blue-100"
            >
              生成初版方案
            </button>
          </div>

          <div className="grid gap-6 p-5 xl:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-5">
              <div className="mb-4 text-sm font-semibold text-slate-900">活动输入维度</div>
              <div className="space-y-3">
                <div>
                  <div className="mb-2 text-xs font-medium text-slate-500">活动目标</div>
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(goalPlans) as Array<keyof typeof goalPlans>).map((goal) => (
                      <button
                        key={goal}
                        type="button"
                        onClick={() => setActiveGoal(goal)}
                        className={`rounded-full border px-3 py-1 text-sm transition ${
                          activeGoal === goal ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {goal}
                      </button>
                    ))}
                  </div>
                </div>
                {[
                  ['活动目的', 'purpose', '这次活动最核心的业务目的是什么'],
                  ['活动时间', 'timeRange', '例如：4.01 - 4.07'],
                  ['传播渠道', 'channels', '例如：小程序 / 公众号 / 企业微信 / 朋友圈'],
                  ['活动主题', 'theme', '例如：春季上新互动周'],
                  ['活动预算', 'budget', '例如：¥30,000'],
                ].map(([label, key, placeholder]) => (
                  <label key={label} className="block rounded-[16px] border border-slate-200 bg-white px-4 py-3">
                    <div className="text-xs font-medium text-slate-500">{label}</div>
                    <input
                      value={formValues[key as keyof typeof formValues] as string}
                      onChange={(e) =>
                        setFormValues((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      className="mt-2 w-full border-0 bg-transparent p-0 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
                      placeholder={placeholder}
                    />
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {generatedPlan.schedule.map(([title, desc, goal]) => (
                <div key={title} className="rounded-[22px] border border-slate-200 bg-[linear-gradient(180deg,#fbfdff,#f5f8fd)] p-5">
                  <div className="text-base font-semibold text-slate-900">{title}</div>
                  <div className="mt-3 text-sm leading-7 text-slate-600">{desc}</div>
                  <div className="mt-4 rounded-[14px] border border-blue-100 bg-white px-3 py-3 text-xs font-medium text-blue-700">{goal}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 border-t border-slate-100 p-5 md:grid-cols-3 xl:grid-cols-5">
            {[
              ['活动目标', generatedPlan.goal],
              ['活动预算', generatedPlan.budget],
              ['活动时间', generatedPlan.timeRange],
              ['活动主题', generatedPlan.theme],
              ['活动流程', '预热 / 爆发 / 承接'],
            ].map(([title, value]) => (
              <div key={title} className="rounded-[18px] border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-xs font-medium text-slate-500">{title}</div>
                <div className="mt-2 text-sm font-semibold leading-6 text-slate-900">{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
            <h4 className="flex items-center text-lg font-semibold text-slate-900">
              <PieChart className="mr-2 h-5 w-5 text-indigo-500" />
              活动核心数据维度
            </h4>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(channelRows) as Array<keyof typeof channelRows>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveChannelMetric(key)}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    activeChannelMetric === key ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed">
              <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
                <tr>
                  {['渠道/类型', '启动量', '参与率', '初始参与人数', 'K 值', '拉新粉丝', '企微添加率'].map((item) => (
                    <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm text-slate-700">
                {[
                  ['往期平均数据', '12,800', '18.6%', '2,380', '0.74', '426', '21.3%'],
                  ['本次活动数据', '16,200', '24.8%', '3,215', '1.12', '905', '34.7%'],
                  channelRows[activeChannelMetric],
                ].map((row) => (
                  <tr key={row[0]} className="border-b border-slate-100">
                    {row.map((item, cellIndex) => (
                      <td key={`${row[0]}-${cellIndex}`} className={`px-5 py-4 ${cellIndex === 0 ? 'font-medium text-slate-900' : ''}`}>
                        {item}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.96fr_1.04fr]">
          <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
            <div className="border-b border-slate-100 px-6 py-4">
              <h4 className="flex items-center text-lg font-semibold text-slate-900">
                <Settings className="mr-2 h-5 w-5 text-slate-500" />
                活动联动规则
              </h4>
            </div>
            <div className="space-y-3 p-5">
              {[
                '公众号新增下滑时，自动减少纯权益内容，把高互动栏目切回“找不同 / 猜谜语 / 问答互动”。',
                '活动启动后先用利益点承接到企微，再走 2-3 个月教育内容，而不是直接发礼品。',
                '若企业微信新增上升但朋友圈互动下降，系统自动提醒内容组调整栏目结构而不是一味加投放。',
              ].map((item, index) => (
                <div key={item} className="rounded-[18px] border border-slate-200 bg-slate-50/70 px-4 py-4 text-sm leading-7 text-slate-700">
                  <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700">
                    {index + 1}
                  </span>
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h4 className="flex items-center text-lg font-semibold text-slate-900">
                <Activity className="mr-2 h-5 w-5 text-emerald-500" />
                活动复盘
              </h4>
              <div className="flex gap-2">
                {(['活动中', '活动结束'] as const).map((phase) => (
                  <button
                    key={phase}
                    type="button"
                    onClick={() => setReviewPhase(phase)}
                    className={`rounded-full border px-3 py-1 text-sm transition ${
                      reviewPhase === phase ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {phase}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2 xl:grid-cols-3">
              {reviewTrendCards.map((card) => (
                <div key={card.title} className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-medium text-slate-500">{card.title}</div>
                      <div className="mt-2 text-lg font-semibold text-slate-900">{card.current}</div>
                    </div>
                    <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-600">
                      ↑ {card.delta}
                    </div>
                  </div>
                  <div className="mt-4 rounded-[14px] border border-white bg-white px-3 py-3">
                    {renderSparkline(card.series)}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                    <span>预热期</span>
                    <span>爆发期</span>
                    <span>承接期</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 p-5 md:grid-cols-2">
              <div className="rounded-[18px] border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-2 text-sm font-medium text-slate-700">复盘总结</div>
                <div className="text-sm leading-7 text-slate-600">{generatedReviewMetrics.summary}</div>
              </div>
              <div className="rounded-[18px] border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-2 text-sm font-medium text-slate-700">问题定位</div>
                <div className="text-sm leading-7 text-slate-600">{generatedReviewMetrics.issues}</div>
              </div>
              <div className="rounded-[18px] border border-blue-100 bg-blue-50 p-4 md:col-span-2">
                <div className="mb-2 text-sm font-medium text-blue-700">下轮优化建议</div>
                <div className="text-sm leading-7 text-blue-900">{generatedReviewMetrics.advice}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AppIcon = ({ icon, label, onClick, color, badge }: any) => (
  <div className="flex flex-col items-center cursor-pointer group" onClick={onClick}>
    <div className={`relative w-14 h-14 rounded-2xl flex items-center justify-center mb-3 shadow-sm transition-transform group-hover:scale-105 group-active:scale-95 ${color}`}>
      {icon}
      {badge ? <span className="absolute -top-2 -right-2 rounded-full bg-red-500 px-2 py-0.5 text-[10px] text-white">{badge}</span> : null}
    </div>
    <span className="text-sm text-gray-700 group-hover:text-gray-900">{label}</span>
  </div>
);

const Workspace = () => {
  const roiScenarios = [
    { label: '标准版', monthlyCost: '¥28,000', replacement: '2.4 人', monthlySave: '¥42,800', payback: '2.3 个月' },
    { label: '增长版', monthlyCost: '¥36,000', replacement: '3.1 人', monthlySave: '¥58,600', payback: '1.7 个月' },
    { label: '大促版', monthlyCost: '¥52,000', replacement: '4.8 人', monthlySave: '¥81,300', payback: '1.2 个月' },
  ];
  const [activeScenario, setActiveScenario] = useState(roiScenarios[0]);
  const liveEvents = [
    ['20:18', '朋友圈已发布', '羽绒马甲上新内容已进入回收观察'],
    ['20:24', '客服话术更新', '发货时效说明已同步到客服知识库'],
    ['20:31', '标签新增', '12 位用户被加入“尺码敏感客户”'],
    ['20:36', '活动联动触发', '评论区“试穿图”热词触发私聊承接'],
    ['20:42', '经验沉淀', '新增 2 条高满意尺码解释模板'],
  ];
  const linkedStatuses = [
    ['朋友圈内容工厂', '已生成 2 个高互动版本', 'text-blue-700 bg-blue-50 border-blue-100'],
    ['AI 客服知识库', '已同步最新发货与尺码卡片', 'text-emerald-700 bg-emerald-50 border-emerald-100'],
    ['活动追单池', '新增 9 位高意向客户', 'text-orange-700 bg-orange-50 border-orange-100'],
    ['品牌记忆模块', '新增 3 条内容风格偏好', 'text-purple-700 bg-purple-50 border-purple-100'],
  ];
  const issueBreakdown = [
    ['发货时效', '268 条', '21%', 'w-[84%]'],
    ['尺码判断', '241 条', '19%', 'w-[76%]'],
    ['SKU 对比', '196 条', '15%', 'w-[61%]'],
    ['售后退换', '128 条', '10%', 'w-[40%]'],
  ];
  const qualitySignals = [
    ['AI 独立解决率', '73%', '+11%'],
    ['一次回复解决率', '68%', '+9%'],
    ['转人工率', '17%', '-6%'],
    ['客户满意度', '92%', '+4%'],
  ];
  const assetOutputs = [
    '新增 26 条发货/尺码标准话术',
    '沉淀 14 张高转化商品卡与物流卡',
    '识别 3 个需要补图的低转化 SKU',
  ];

  return (
  <div className="p-8 bg-gray-50 h-full overflow-y-auto">
    <div className="max-w-6xl mx-auto">
      <div className="mb-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="mb-4 flex items-center gap-3">
              <span className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">近 72 小时经营分析</span>
              <span className="rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">AI 接管效率持续上升</span>
            </div>
            <h2 className="text-2xl font-bold mb-2 text-gray-900">AI 客服经营工作台</h2>
            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ['总消息量', '1,286', '较上周期 +18%'],
                ['AI 独立处理', '913', '覆盖率 73%'],
                ['转人工节省工时', '57 小时', '相当于 2.4 人天'],
                ['新增经验沉淀', '182 条', '含话术/卡片/规则'],
              ].map(([title, value, desc]) => (
                <div key={title} className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                  <div className="text-xs text-gray-500">{title}</div>
                  <div className="mt-2 text-2xl font-semibold text-gray-900">{value}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm font-medium text-gray-900">高频问题结构</div>
                <div className="mt-4 space-y-3">
                  {issueBreakdown.map(([label, count, ratio, width]) => (
                    <div key={label}>
                      <div className="mb-1 flex items-center justify-between text-xs text-gray-600">
                        <span>{label}</span>
                        <span>{count} · {ratio}</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-200">
                        <div className={`h-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 ${width}`}></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                <div className="text-sm font-medium text-gray-900">本轮沉淀结果</div>
                <div className="mt-4 space-y-3">
                  {assetOutputs.map((item) => (
                    <div key={item} className="rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm text-gray-600">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-[0.2em] text-gray-500">AI 处理质量</div>
                </div>
                <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">质量向上</div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3">
                {qualitySignals.map(([title, value, delta]) => (
                  <div key={title} className="rounded-xl border border-gray-200 bg-white p-4">
                    <div className="text-xs text-gray-500">{title}</div>
                    <div className="mt-2 flex items-end justify-between">
                      <span className="text-2xl font-semibold text-gray-900">{value}</span>
                      <span className="text-xs font-medium text-emerald-700">{delta}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
              <div className="text-xs uppercase tracking-[0.2em] text-amber-700">系统判断</div>
              <div className="mt-3 text-base font-semibold text-gray-900">当前最该优先优化的是“尺码解释链路”</div>
              <div className="mt-3 text-sm leading-7 text-gray-600">
                尺码问题占比 19%，但转人工率仍高于整体均值 7 个点。原因不是推荐不准，而是解释不够确定、缺少图证。
                优先补强“识图判断 + 同身材案例 + 尺码卡”这一套，预计还能再压 8%-12% 转人工。
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <div className="text-xs uppercase tracking-[0.2em] text-blue-700">资产变化</div>
              <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                {[
                  ['话术库', '96 -> 122'],
                  ['商品卡', '18 -> 32'],
                  ['规则动作', '41 -> 57'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-blue-100 bg-white px-3 py-4">
                    <div className="text-xs text-gray-500">{label}</div>
                    <div className="mt-2 text-sm font-semibold text-gray-900">{value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-10 grid grid-cols-1 gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">业务总览</h3>
            </div>
            <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">导出周报</button>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            {[
              ['本周可节省人工', '¥42,800'],
              ['AI 接管率', '73%'],
              ['朋友圈带来私聊', '148'],
              ['预计新增成交', '37 单'],
            ].map(([title, value]) => (
              <div key={title} className="flex min-h-[104px] flex-col justify-between rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="min-h-[32px] text-xs leading-4 text-gray-500">{title}</div>
                <div className="mt-3 text-2xl font-semibold text-gray-900">{value}</div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="flex min-h-[228px] flex-col rounded-xl border border-green-100 bg-green-50 p-4">
              <div className="text-sm font-medium text-green-700">当前最值得加预算</div>
              <div className="mt-2 text-base font-semibold text-gray-900">轻盈羽绒马甲</div>
              <div className="mt-3 text-sm leading-7 text-gray-600">咨询量、私聊率、转化都领先，建议加内容投放和库存保障。</div>
            </div>
            <div className="flex min-h-[228px] flex-col rounded-xl border border-amber-100 bg-amber-50 p-4">
              <div className="text-sm font-medium text-amber-700">当前最大风险</div>
              <div className="mt-2 text-base font-semibold text-gray-900">商务羊毛大衣素材不足</div>
              <div className="mt-3 text-sm leading-7 text-gray-600">图不够、对比弱、缺少真人试穿，导致咨询和成交都偏低。</div>
            </div>
            <div className="flex min-h-[228px] flex-col rounded-xl border border-blue-100 bg-blue-50 p-4">
              <div className="text-sm font-medium text-blue-700">下周最该做的事</div>
              <div className="mt-2 text-base font-semibold text-gray-900">继续扩 AI 客服接管范围</div>
              <div className="mt-3 text-sm leading-7 text-gray-600">优先把尺码问题与 SKU 对比问题做成更强的自动卡片。</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">品牌视觉池</h3>
              </div>
            </div>
          <div className="grid grid-cols-2 gap-3">
            {[brandEditorial, rackDisplay, campaignPortrait, fashionModel].map((src, index) => (
              <img key={index} src={src} alt={`视觉池 ${index + 1}`} className="h-36 w-full rounded-xl border border-gray-200 object-cover" />
            ))}
          </div>
        </div>
      </div>

      <div className="mb-10 grid grid-cols-1 gap-6 xl:grid-cols-[0.88fr_1.12fr]">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">实时事件流</h3>
              </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">Live</span>
          </div>
          <div className="space-y-3">
            {liveEvents.map(([time, title, desc]) => (
              <div key={`${time}-${title}`} className="flex gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="w-14 shrink-0 text-sm font-semibold text-gray-900">{time}</div>
                <div className="min-w-0">
                  <div className="font-semibold text-gray-900">{title}</div>
                  <div className="mt-1 text-sm text-gray-600 leading-6">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">模块联动状态</h3>
              </div>
            <button className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">查看完整链路</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {linkedStatuses.map(([title, desc, tone]) => (
              <div key={title} className={`rounded-xl border p-4 ${tone}`}>
                <div className="text-sm font-semibold">{title}</div>
                <div className="mt-2 text-sm leading-6">{desc}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-sm">
              <div className="rounded-lg bg-white px-3 py-3 text-gray-700 border border-gray-200">发布一条朋友圈内容</div>
              <div className="rounded-lg bg-white px-3 py-3 text-gray-700 border border-gray-200">评论区触发“试穿图”关键词</div>
              <div className="rounded-lg bg-white px-3 py-3 text-gray-700 border border-gray-200">私聊自动承接到尺码问题</div>
              <div className="rounded-lg bg-white px-3 py-3 text-gray-700 border border-gray-200">高满意回复沉淀进知识库</div>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-10 grid grid-cols-1 gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">待确认事项</h3>
            </div>
            <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">3 项待确认</span>
          </div>
          <div className="space-y-4">
            {[
              ['补拍商务羊毛大衣真人图', '当前素材不足，拖累咨询与成交。建议本周内补 6 张通勤场景实拍。'],
              ['追加羽绒马甲活动预算', '该 SKU 内容和客服承接效率最高，追加预算能最快放大成交。'],
              ['扩大尺码问题 AI 自动化', '尺码问题最适合做成标准卡片，能继续压缩人工工时。'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <div className="font-semibold text-gray-900">{title}</div>
                <div className="mt-2 text-sm text-gray-600 leading-7">{desc}</div>
                <div className="mt-3 flex gap-2">
                  <button className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white">标记已确认</button>
                  <button className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700">延后处理</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">经营异常提醒</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                ['投诉苗头上升', '尺码解释不够具体', '建议补“为什么推荐这个尺码”说明卡'],
                ['素材不均衡', '羊毛大衣咨询过低', '建议优先补拍上身图和对比图'],
                ['评论区断层', '周五内容私聊高但评论少', '建议增加评论领图动作'],
              ].map(([title, value, desc]) => (
                <div key={title} className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                  <div className="text-sm font-medium text-amber-700">{title}</div>
                  <div className="mt-2 text-base font-semibold text-gray-900">{value}</div>
                  <div className="mt-2 text-sm text-gray-600 leading-6">{desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">本周机会清单</h3>
              <button className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">一键生成执行单</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                ['机会 1', '把高频发货问题做成置顶卡片', '预计继续减少 8-12% 的转人工'],
                ['机会 2', '高意向未成交客户做活动日追单', '预计新增 9-15 单成交'],
                ['机会 3', '主理人风格内容扩到新品线', '预计拉高新品冷启动私聊率'],
              ].map(([title, value, desc]) => (
                <div key={title} className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <div className="text-sm font-medium text-blue-700">{title}</div>
                  <div className="mt-2 text-base font-semibold text-gray-900">{value}</div>
                  <div className="mt-2 text-sm text-gray-600 leading-6">{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
  );
};

const Workbench = ({ openApp }: any) => (
  <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
    <div className="w-full space-y-5">
      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-700">
              Application Hub
            </div>
            <h2 className="flex items-center text-xl font-semibold text-slate-900">
              <Briefcase className="mr-2 h-5 w-5 text-blue-500" />
              工作台
            </h2>
            <p className="mt-2 text-sm text-slate-500">把内容、客户和经营分析能力收进同一套工作入口，按场景快速进入。</p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-4">
            <div className="rounded-[16px] border border-blue-100 bg-blue-50 px-4 py-3 text-blue-700">内容模块 3 个</div>
            <div className="rounded-[16px] border border-rose-100 bg-rose-50 px-4 py-3 text-rose-700">客服模块 2 个</div>
            <div className="rounded-[16px] border border-indigo-100 bg-indigo-50 px-4 py-3 text-indigo-700">客户模块 3 个</div>
            <div className="rounded-[16px] border border-emerald-100 bg-emerald-50 px-4 py-3 text-emerald-700">联动场景 7 条</div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="flex items-center text-lg font-semibold text-slate-900">
            <FileText className="mr-2 h-5 w-5 text-blue-500" />
            内容运营
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['朋友圈创作', '生成文案、配图和内容版本', () => openApp('moments'), 'NEW', 'from-blue-500 to-cyan-400', <FileText className="h-6 w-6 text-white" />],
            ['知识库', '维护规则、摘要和可调用资产', () => openApp('knowledge'), '', 'from-emerald-500 to-green-400', <BookOpen className="h-6 w-6 text-white" />],
            ['数据分析', '查看渠道数据、BI 图和明细表', () => openApp('data'), '', 'from-orange-500 to-amber-400', <PieChart className="h-6 w-6 text-white" />],
          ].map(([title, desc, onClick, badge, gradient, icon]) => (
            <button key={title as string} type="button" onClick={onClick as () => void} className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-5 text-left transition hover:border-slate-300 hover:bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className={`flex h-14 w-14 items-center justify-center rounded-[18px] bg-gradient-to-br ${gradient as string} shadow-[0_14px_32px_rgba(81,118,214,0.18)]`}>
                  {icon as React.ReactNode}
                </div>
                {badge ? <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">{badge as string}</span> : null}
              </div>
              <div className="mt-5 text-base font-semibold text-slate-900">{title as string}</div>
              <div className="mt-2 text-sm leading-7 text-slate-500">{desc as string}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="flex items-center text-lg font-semibold text-slate-900">
            <Users className="mr-2 h-5 w-5 text-indigo-500" />
            客户运营
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['标签管理', '查看规则、标签规模和样本池', () => openApp('tags'), '', 'from-indigo-500 to-violet-400', <Tag className="h-6 w-6 text-white" />],
            ['客户关怀', '审核话术、查看服务效果和批量推送', () => openApp('care'), 'HOT', 'from-rose-500 to-pink-400', <Heart className="h-6 w-6 text-white" />],
            ['图片设计', '生成商品图、活动图和视觉方案', () => openApp('design'), '', 'from-purple-500 to-fuchsia-400', <ImageIcon className="h-6 w-6 text-white" />],
            ['活动策划', '配置活动目标、节奏和复盘', () => openApp('event'), '', 'from-teal-500 to-cyan-400', <Calendar className="h-6 w-6 text-white" />],
            ['跟踪辅导', '查看执行进展和跟踪动作', () => openApp('tracking'), '', 'from-pink-500 to-rose-400', <Activity className="h-6 w-6 text-white" />],
          ].map(([title, desc, onClick, badge, gradient, icon]) => (
            <button key={title as string} type="button" onClick={onClick as () => void} className="rounded-[22px] border border-slate-200 bg-slate-50/70 p-5 text-left transition hover:border-slate-300 hover:bg-white">
              <div className="flex items-start justify-between gap-3">
                <div className={`flex h-14 w-14 items-center justify-center rounded-[18px] bg-gradient-to-br ${gradient as string} shadow-[0_14px_32px_rgba(81,118,214,0.18)]`}>
                  {icon as React.ReactNode}
                </div>
                {badge ? <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">{badge as string}</span> : null}
              </div>
              <div className="mt-5 text-base font-semibold text-slate-900">{title as string}</div>
              <div className="mt-2 text-sm leading-7 text-slate-500">{desc as string}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  </div>
);

const ChatsView = () => {
  const chatScenarios = [
    {
      id: 'size',
      title: '王小姐',
      subtitle: '[AI 识图] 判断上身偏修身，已附同身材尺码建议',
      time: '09:58',
      headerTitle: '王小姐',
      headerHint: 'AI 已开启：图片识别、尺码判断、试穿案例推荐',
      avatar: <img src={fashionModel} alt="王小姐" className="h-full w-full object-cover" />,
      timeline: '10:18',
      summary: 'AI 完成客户上身图识别，并生成尺码对比卡，后续同类问题可直接复用。',
      messages: (
        <>
          <div className="flex items-start flex-row-reverse">
            <div className="w-10 h-10 overflow-hidden rounded ml-3 shrink-0">
              <img src={fashionModel} alt="客户头像" className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col items-end">
              <div className="text-xs text-gray-500 mb-1">王小姐</div>
              <div className="bg-[#95EC69] p-3 rounded-lg rounded-tr-none shadow-sm text-sm text-gray-900 max-w-md">
                我刚拍了上身图，你帮我看一下这个羽绒马甲穿 M 还是 L？我怕肩膀卡。
              </div>
              <div className="mt-2 overflow-hidden rounded-2xl border border-[#7FD15B] bg-white shadow-sm">
                <img src={fashionModel} alt="客户上传上身图" className="h-44 w-64 object-cover" />
                <div className="px-3 py-2 text-xs text-gray-500">客户上传图片 · AI 已识别版型、肩线和衣长落点</div>
              </div>
            </div>
          </div>

          <div className="flex items-start">
            <div className="w-10 h-10 bg-white rounded mr-3 shrink-0 border border-blue-100 flex items-center justify-center">
              <Bot className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">AI 助手</div>
              <div className="bg-white p-3 rounded-lg rounded-tl-none shadow-sm text-sm text-gray-800 max-w-xl border border-gray-100">
                我看了这张上身图，你的肩线位置正常，胸围还有余量。结合你说“怕肩膀卡”，我更推荐
                <span className="font-semibold text-emerald-600"> L 码</span>，这样内搭薄针织会更顺。
              </div>
              <div className="mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm max-w-xl">
                <div className="grid grid-cols-2 gap-0">
                  <img src={clothingFlatlay} alt="尺码对比图" className="h-40 w-full object-cover" />
                  <div className="p-4 text-sm text-gray-700">
                    <div className="text-sm font-medium text-gray-900">AI 尺码对比卡</div>
                    <div className="mt-2 space-y-2 text-xs text-gray-500">
                      <div>推荐尺码：L</div>
                      <div>判断依据：肩线正常，胸围余量约 6-8cm</div>
                      <div>同身材客诉率：L 低于 M 12%</div>
                      <div>建议搭配：内搭薄针织更顺，厚卫衣不压肩</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ),
    },
    {
      id: 'image-reply',
      title: '李四 (高意向)',
      subtitle: '[图文回复] 已发送实拍图、物流卡和场景对比',
      time: '10:06',
      headerTitle: '李四 (高意向)',
      headerHint: 'AI 已开启：商品对比、实拍图回复、物流时效卡片',
      avatar: (
        <div className="w-full h-full bg-green-100 rounded flex items-center justify-center">
          <User className="text-green-500 w-6 h-6" />
        </div>
      ),
      timeline: '10:06',
      summary: 'AI 根据问题自动调用商品素材和物流知识，回复里直接带图，不需要人工临时找图。',
      messages: (
        <>
          <div className="flex items-start flex-row-reverse">
            <div className="w-10 h-10 bg-blue-200 rounded ml-3 shrink-0"></div>
            <div className="flex flex-col items-end">
              <div className="text-xs text-gray-500 mb-1">李四</div>
              <div className="bg-[#95EC69] p-3 rounded-lg rounded-tr-none shadow-sm text-sm text-gray-900 max-w-md">
                羽绒马甲和针织套装哪个更适合通勤？另外今天下单大概什么时候能到？
              </div>
            </div>
          </div>

          <div className="flex items-start">
            <div className="w-10 h-10 bg-white rounded mr-3 shrink-0 border border-blue-100 flex items-center justify-center">
              <Bot className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">AI 助手</div>
              <div className="bg-white p-3 rounded-lg rounded-tl-none shadow-sm text-sm text-gray-800 max-w-xl border border-gray-100">
                通勤更推荐羽绒马甲，轻便、不压个子；针织套装更适合室内和轻松场景。我把对比图和发货说明一起发你，方便你直接判断。
              </div>
              <div className="mt-2 grid max-w-xl grid-cols-2 gap-3">
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <img src={campaignPortrait} alt="通勤实拍图" className="h-40 w-full object-cover" />
                  <div className="px-3 py-3">
                    <div className="text-sm font-medium text-gray-900">通勤实拍参考</div>
                    <div className="mt-1 text-xs text-gray-500">羽绒马甲更利落，适合通勤外穿和通勤路上叠搭。</div>
                  </div>
                </div>
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <img src={campaignShot} alt="物流时效卡" className="h-40 w-full object-cover" />
                  <div className="px-3 py-3">
                    <div className="text-sm font-medium text-gray-900">发货时效卡</div>
                    <div className="mt-1 text-xs text-gray-500">18:00 前付款当天出库，江浙沪多数城市次日达。</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ),
    },
    {
      id: 'handoff',
      title: 'VIP 客户群',
      subtitle: 'AI 助手：已创建售前协同群，并同步尺码与发货摘要',
      time: '10:42',
      headerTitle: 'VIP 客户群 (42)',
      headerHint: 'AI 已开启：转人工协同、群内摘要同步、历史意图继承',
      avatar: (
        <div className="w-full h-full bg-blue-100 rounded flex items-center justify-center">
          <Users className="text-blue-500 w-6 h-6" />
        </div>
      ),
      timeline: '10:30',
      summary: '客户触发转人工后，AI 自动拉群并同步上下文，人工直接从成交动作开始。',
      messages: (
        <>
          <div className="flex items-start flex-row-reverse">
            <div className="w-10 h-10 overflow-hidden rounded ml-3 shrink-0">
              <img src={fashionModel} alt="客户头像" className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-col items-end">
              <div className="text-xs text-gray-500 mb-1">王小姐</div>
              <div className="bg-[#95EC69] p-3 rounded-lg rounded-tr-none shadow-sm text-sm text-gray-900 max-w-md">
                还有吗？我想看一下实拍和发货时间。要不你帮我转人工，我想直接确认。
              </div>
            </div>
          </div>

          <div className="flex items-start">
            <div className="w-10 h-10 bg-white rounded mr-3 shrink-0 border border-blue-100 flex items-center justify-center">
              <Bot className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">AI 助手</div>
              <div className="bg-white p-3 rounded-lg rounded-tl-none shadow-sm text-sm text-gray-800 max-w-xl border border-gray-100">
                可以，我先把实拍图和发货说明发给你，同时已为你创建
                <span className="font-medium text-gray-900">“售前协同群”</span>，值班顾问会直接接入，不需要你重复描述问题。
              </div>
              <div className="mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm max-w-xl">
                <img src={campaignPortrait} alt="实拍参考图" className="h-44 w-full object-cover" />
                <div className="border-t border-gray-100 px-4 py-3">
                  <div className="text-sm font-medium text-gray-900">实拍参考 + 发货说明</div>
                  <div className="mt-1 text-xs text-gray-500">18:00 前付款当天出库，江浙沪多数城市次日达，已自动匹配优先仓。</div>
                </div>
              </div>
            </div>
          </div>

          <div className="self-center rounded-full bg-gray-200 px-4 py-2 text-xs text-gray-500">
            系统通知：AI 已创建“售前协同群 (客户 + 值班顾问 + AI 助手)”，并自动同步用户画像、咨询摘要、推荐尺码与已发送图片。
          </div>

          <div className="flex items-start">
            <div className="w-10 h-10 bg-amber-100 rounded mr-3 shrink-0 flex items-center justify-center">
              <User className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <div className="text-xs text-gray-500 mb-1">值班顾问</div>
              <div className="bg-white p-3 rounded-lg rounded-tl-none shadow-sm text-sm text-gray-800 max-w-md border border-gray-100">
                我这边已经接到你的尺码和发货需求了，刚才 AI 给你的 L 码建议我确认没问题。如果你现在下单，我帮你备注优先仓。
              </div>
            </div>
          </div>
        </>
      ),
    },
  ];

  const [activeChatId, setActiveChatId] = useState(chatScenarios[0].id);
  const activeChat = chatScenarios.find((item) => item.id === activeChatId) ?? chatScenarios[0];

  return (
    <div className="flex h-full bg-white">
      <div className="w-80 border-r border-gray-200 flex flex-col bg-[#F7F7F7]">
        <div className="h-16 flex items-center px-4 border-b border-gray-200 bg-[#F7F7F7]">
          <div className="bg-gray-200 rounded-md flex items-center px-2 py-1.5 flex-1">
            <Search className="w-4 h-4 text-gray-500 mr-2" />
            <input type="text" placeholder="搜索" className="bg-transparent outline-none text-sm w-full" />
          </div>
          <button className="ml-3 w-8 h-8 bg-gray-200 rounded-md flex items-center justify-center hover:bg-gray-300">
            <Plus className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {chatScenarios.map((chat) => (
            <div
              key={chat.id}
              className={`p-3 flex items-center cursor-pointer transition-colors ${
                chat.id === activeChatId ? 'bg-[#C6C6C6]' : 'hover:bg-[#EBEBEB]'
              }`}
              onClick={() => setActiveChatId(chat.id)}
            >
              <div className="w-10 h-10 rounded mr-3 overflow-hidden shrink-0">{chat.avatar}</div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className="font-medium text-gray-900 text-base truncate">{chat.title}</h4>
                  <span className="text-xs text-gray-500 shrink-0 ml-2">{chat.time}</span>
                </div>
                <p className="text-sm text-gray-500 truncate">{chat.subtitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-[#F5F5F5]">
        <div className="h-16 border-b border-gray-200 flex items-center justify-between px-6 bg-[#F5F5F5]">
          <div>
            <h2 className="text-xl font-medium text-gray-900">{activeChat.headerTitle}</h2>
          </div>
          <MoreHorizontal className="w-6 h-6 text-gray-500 cursor-pointer hover:text-gray-700" />
        </div>

        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4">
          <div className="text-center">
            <span className="text-xs text-gray-400 bg-gray-200 px-2 py-1 rounded">{activeChat.timeline}</span>
          </div>

          {activeChat.messages}

        </div>

        <div className="h-40 border-t border-gray-200 bg-white flex flex-col">
          <div className="h-10 flex items-center px-4 space-x-4 text-gray-500">
            <ImageIcon className="w-5 h-5 cursor-pointer hover:text-gray-700" />
            <FileText className="w-5 h-5 cursor-pointer hover:text-gray-700" />
          </div>
          <textarea
            className="flex-1 w-full resize-none outline-none p-4 text-sm"
            placeholder="输入消息..."
          ></textarea>
          <div className="h-12 flex justify-end items-center px-4 pb-2">
            <button className="px-6 py-1.5 bg-[#E9E9E9] text-[#07C160] hover:bg-[#D2D2D2] rounded text-sm font-medium transition-colors">
              发送(S)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const ContactsView = () => (
  <div className="app-soft-scroll h-full w-full overflow-y-auto bg-transparent p-4 md:p-5">
    <div className="w-full space-y-5">
      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-blue-700">
              Customer Layering
            </div>
            <h3 className="flex items-center text-lg font-semibold text-slate-900">
              <Users className="mr-2 h-5 w-5 text-blue-500" />
              客户分层总览
            </h3>
            <p className="mt-2 text-sm text-slate-500">统一查看关键分层规模、行为状态和系统建议，直接进入下一步客户动作。</p>
          </div>
          <button className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
            导出客户清单
          </button>
        </div>
        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-4">
          {[
            ['高意向未成交', '76', '最近 7 天高意向未转化客户'],
            ['发货敏感客户', '268', '物流咨询触发频次最高'],
            ['尺码敏感客户', '193', '适合优先推试穿图'],
            ['品牌种草客群', '112', '更适合长期内容养熟'],
          ].map(([title, value, note]) => (
            <div key={title} className="rounded-[20px] border border-slate-200 bg-slate-50/70 p-5">
              <div className="text-xs font-medium text-slate-500">{title}</div>
              <div className="mt-3 text-3xl font-semibold text-slate-900">{value}</div>
              <div className="mt-2 text-sm text-slate-500">{note}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-[28px] border border-white/80 bg-white/88 shadow-[0_18px_48px_rgba(125,147,196,0.12)]">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <h4 className="flex items-center text-lg font-semibold text-slate-900">
            <PieChart className="mr-2 h-5 w-5 text-indigo-500" />
            客户明细表
          </h4>
          <div className="flex items-center gap-2">
            <button className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">筛选视图</button>
            <button className="rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">导出 Excel</button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full table-fixed">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-500">
              <tr>
                {['客户', '标签', '意向等级', '最近行为', '系统建议', '下一步动作'].map((item) => (
                  <th key={item} className="border-b border-slate-100 px-5 py-3">{item}</th>
                ))}
              </tr>
            </thead>
            <tbody className="text-sm text-slate-700">
              {[
                ['陈女士', '高意向未成交', 'A', '浏览 2 个 SKU', '活动当天重点跟进，优先发送对比卡与限时提醒', '加入活动追单名单'],
                ['Lily', '尺码敏感客户', 'A-', '查看 2 次试穿图', '优先推送同身材试穿图和尺码卡，降低转人工概率', '发送尺码卡片'],
                ['赵先生', '发货敏感客户', 'B+', '询问物流 3 次', '优先用物流承诺和仓库节点卡片降低疑虑', '发送物流说明'],
                ['王小姐', '品牌种草客群', 'B', '朋友圈互动高', '适合持续接收主理人风格内容，逐步养熟后再转化', '加入内容养熟池'],
                ['苏女士', '售后关注客户', 'B-', '查看退换说明', '先给确定性，再同步流程，避免直接甩规则', '发送售后说明'],
              ].map(([name, tag, level, action, suggestion, next], index) => (
                <tr key={name} className="border-b border-slate-100">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img src={index % 2 === 0 ? fashionModel : clothingFlatlay} alt={name} className="h-10 w-10 rounded-[14px] border border-slate-200 object-cover" />
                      <div>
                        <div className="font-medium text-slate-900">{name}</div>
                        <div className="text-xs text-slate-500">最近更新时间 10 分钟前</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span className="inline-flex rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">{tag}</span>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-900">{level}</td>
                  <td className="px-5 py-4">{action}</td>
                  <td className="px-5 py-4 leading-7">{suggestion}</td>
                  <td className="px-5 py-4">
                    <span className="inline-flex rounded-full bg-slate-900 px-3 py-1.5 text-xs text-white">{next}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
);

const NavItem = ({ icon, label, active, onClick }: any) => (
  <button
    className={`group flex w-full flex-col items-center rounded-3xl px-2 py-3 transition-all ${
      active
        ? 'bg-white text-blue-600 shadow-[0_14px_34px_rgba(81,118,214,0.18)]'
        : 'text-slate-400 hover:bg-white/70 hover:text-slate-600'
    }`}
    onClick={onClick}
    type="button"
  >
    <div
      className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-all ${
        active ? 'bg-blue-50 text-blue-600' : 'bg-transparent text-current'
      }`}
    >
      {React.cloneElement(icon, { className: 'w-5 h-5' })}
    </div>
    <span className={`mt-2 text-xs font-medium ${active ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`}>{label}</span>
  </button>
);

export default function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [momentsHistory, setMomentsHistory] = useState<MomentsHistoryRecord[]>([]);
  const navItems = [
    { key: 'dashboard', label: 'AI驾驶舱', icon: <Home /> },
    { key: 'chats', label: 'AI客服', icon: <MessageCircle /> },
    { key: 'contacts', label: '客户分层', icon: <Users /> },
    { key: 'workspace', label: '工作台', icon: <Briefcase /> },
  ] as const;

  const renderContent = () => {
    if (activeApp) {
      if (activeApp === 'moments') return <MomentsApp onAddHistoryRecord={(record) => setMomentsHistory((prev) => [record, ...prev].slice(0, 12))} />;
      if (activeApp === 'care') return <CustomerCareApp />;
      if (activeApp === 'data') return <DataAnalysisApp momentsHistory={momentsHistory} />;
      if (activeApp === 'tracking') return <TrackingApp />;
      if (activeApp === 'knowledge') return <KnowledgeApp />;
      if (activeApp === 'tags') return <TagsApp />;
      if (activeApp === 'design') return <DesignApp />;
      if (activeApp === 'event') return <EventApp />;
      return <div className="flex-1 bg-gray-50 flex items-center justify-center text-gray-400 text-lg">待开发</div>;
    }
    
    switch (currentTab) {
      case 'chats': return <ChatsView />;
      case 'dashboard': return <Workspace />;
      case 'workspace': return <Workbench openApp={setActiveApp} />;
      case 'contacts': return <ContactsView />;
      default: return <div className="flex-1 bg-gray-50 flex items-center justify-center text-gray-400 text-lg">待开发</div>;
    }
  };

  const getTitle = () => {
    if (activeApp === 'moments') return '朋友圈创作';
    if (activeApp === 'care') return '客户关怀';
    if (activeApp === 'data') return '数据分析';
    if (activeApp === 'tracking') return '跟踪辅导';
    if (activeApp === 'knowledge') return '知识库';
    if (activeApp === 'tags') return '标签管理';
    if (activeApp === 'design') return '图片设计';
    if (activeApp === 'event') return '活动策划';
    if (currentTab === 'dashboard') return '经营概览';
    if (currentTab === 'chats') return 'AI 客服消息台';
    if (currentTab === 'contacts') return '客户资产';
    if (currentTab === 'workspace') return '应用工作台';
    return null;
  };

  return (
    <div className="min-h-screen bg-transparent p-3 md:p-5">
      <div className="app-shell-card relative flex min-h-[calc(100vh-24px)] w-full overflow-hidden rounded-[36px]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(111,152,255,0.12),transparent_22%),radial-gradient(circle_at_bottom_right,rgba(140,222,255,0.15),transparent_18%)]" />

        <aside className="relative z-10 flex w-[96px] shrink-0 flex-col border-r border-white/80 bg-gradient-to-b from-[#eef4ff] to-[#f6f9ff] px-3 py-5">
          <div className="mb-6 flex items-center justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-[22px] bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-400 text-white shadow-[0_18px_42px_rgba(57,115,255,0.28)]">
              <Bot className="h-7 w-7" />
            </div>
          </div>

          <div className="flex flex-1 flex-col gap-2">
            {navItems.map((item) => (
              <NavItem
                key={item.key}
                icon={item.icon}
                label={item.label}
                active={currentTab === item.key && !activeApp}
                onClick={() => {
                  setCurrentTab(item.key);
                  setActiveApp(null);
                }}
              />
            ))}
          </div>

          <div className="mt-6">
            <NavItem icon={<Menu />} label="更多" active={false} onClick={() => {}} />
          </div>
        </aside>

        <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-[linear-gradient(180deg,rgba(248,251,255,0.92),rgba(241,245,252,0.88))]">
          <header className="flex h-[74px] shrink-0 items-center justify-between border-b border-white/80 px-5 md:px-8">
            <div className="flex min-w-0 items-center gap-4 md:gap-6">
              <div className="hidden items-center gap-3 md:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.26em] text-blue-500">AI SaaS Console</div>
                  <div className="text-lg font-semibold text-slate-900">{getTitle()}</div>
                </div>
              </div>

              <div className="flex h-12 min-w-[260px] max-w-[560px] flex-1 items-center rounded-full border border-white/80 bg-white/88 px-4 shadow-[0_8px_24px_rgba(130,148,190,0.10)]">
                <Search className="mr-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="智能搜索客户、话术、SKU 或内容"
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="ml-4 flex items-center gap-2 md:gap-3">
              {[CircleHelp, Bell, Settings].map((Icon, index) => (
                <button
                  key={index}
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/80 bg-white/88 text-slate-500 shadow-[0_8px_18px_rgba(130,148,190,0.08)] transition hover:text-slate-700"
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
              <div className="hidden items-center gap-3 rounded-[20px] border border-white/80 bg-white/92 px-3 py-2 shadow-[0_10px_22px_rgba(130,148,190,0.10)] sm:flex">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-semibold text-white">管</div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">管理员</div>
                  <div className="text-xs text-slate-500">系统管理员账号</div>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </div>
            </div>
          </header>

          {activeApp && (
            <div className="mx-4 mt-4 flex h-14 shrink-0 items-center rounded-[24px] border border-white/80 bg-white/80 px-5 shadow-[0_12px_28px_rgba(130,148,190,0.12)] md:mx-6">
              <button
                onClick={() => setActiveApp(null)}
                className="flex items-center text-sm font-medium text-slate-500 transition hover:text-slate-900"
                type="button"
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                返回工作台
              </button>
              <div className="mx-4 h-4 w-px bg-slate-200" />
              <div className="text-sm font-semibold text-slate-900">{getTitle()}</div>
            </div>
          )}

          <div className="app-soft-scroll flex-1 overflow-hidden">
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
