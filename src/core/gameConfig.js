/**
 * 《超酷黑金杯》V4.1 全量配置表
 * 完整实装：4大流派共鸣 + 12秘籍 + 装备重铸 + 18主线 + 16词条无尽赛 + 8周事件 + 4量级大满贯 + 6商圈争霸 + 每周主题杯 + 传承碑与弟子 + 成就墙
 */
(function (global) {
  'use strict';

  var SAVE_VERSION = 5;

  var PAL = {
    bg: '#13110F',
    panel: '#1E1A16',
    panelDeep: '#171310',
    panelHi: '#2A231C',
    border: '#4A3D2C',
    gold: '#E8C166',
    goldBright: '#F7D782',
    goldDeep: '#8E6D2F',
    crimson: '#D94F45',
    crimsonDeep: '#5C1E1B',
    cyan: '#7EC8E3',
    cyanDeep: '#1E3A47',
    sage: '#78C28D',
    sageDeep: '#1F3A28',
    cream: '#F4ECE0',
    muted: '#A89B89',
    ink: '#0D0B09'
  };

  var STYLES = [
    {
      id: 'crusher', name: '重炮压迫流', tag: 'heavy', color: '#E07A5F',
      stats: ['str', 'sta'],
      desc1: '2件：重拳破架 +35%，破架眩晕 1.8s（承伤 ×1.45）',
      desc2: '4件：重拳破架 +65%，破架瞬间额外爆发重创'
    },
    {
      id: 'outboxer', name: '游走点刺流', tag: 'agile', color: '#7EC8E3',
      stats: ['spd', 'tec'],
      desc1: '2件：刺拳耗体 -60%，3连刺叠加节奏压制（闪避+12%·削敌体4）',
      desc2: '4件：刺拳 0 耗体，节奏压制每击削敌体 7 并加速出拳'
    },
    {
      id: 'counter', name: '摇闪反击流', tag: 'counter', color: '#F7D782',
      stats: ['tec', 'iq'],
      desc1: '2件：精准摇闪/格挡开启 1.2s 迎击窗（必暴击·破甲40%）',
      desc2: '4件：迎击窗延至 1.5s，迎击暴伤再 +35% 并回体 14'
    },
    {
      id: 'ironchin', name: '铁下巴消耗流', tag: 'tough', color: '#78C28D',
      stats: ['sta', 'iq'],
      desc1: '2件：第2回合起每回合减伤 +6%（封顶24%）·回体 +20%',
      desc2: '4件：第3回合起激活深水压制，全伤害 +22% 且受击回架势'
    }
  ];

  var MANUALS = [
    { id: 'm_hook',   name: '裂石重勾', tag: 'heavy',   cost: 18, maxLv: 5, desc: '重拳伤害 +12%/级，额外破架 +10%' },
    { id: 'm_upper',  name: '升龙上勾', tag: 'heavy',   cost: 24, maxLv: 5, desc: '对手破架眩晕时伤害再 +16%/级' },
    { id: 'm_press',  name: '泰山压顶', tag: 'heavy',   cost: 28, maxLv: 5, desc: '重拳附带压迫威慑，削减对手体能' },
    { id: 'm_jab',    name: '幻影刺拳', tag: 'agile',   cost: 18, maxLv: 5, desc: '刺拳速度与伤害 +10%/级' },
    { id: 'm_foot',   name: '蝶步游走', tag: 'agile',   cost: 22, maxLv: 5, desc: '摇闪耗体 -12%/级，闪避率 +3%' },
    { id: 'm_flurry', name: '暴雨连击', tag: 'agile',   cost: 26, maxLv: 5, desc: '连击每层增伤 +5%/级（最高5层）' },
    { id: 'm_slip',   name: '毫秒摇闪', tag: 'counter', cost: 20, maxLv: 5, desc: '摇闪精准判定窗延长 +12%/级' },
    { id: 'm_parry',  name: '铁臂卸力', tag: 'counter', cost: 22, maxLv: 5, desc: '精准格挡反弹 18%+6%/级 架势伤' },
    { id: 'm_read',   name: '拳商洞察', tag: 'counter', cost: 28, maxLv: 5, desc: '暴击率 +4%/级，迎击破甲额外提升' },
    { id: 'm_chin',   name: '钢铁下巴', tag: 'tough',   cost: 18, maxLv: 5, desc: '最大生命 +8%/级，降被暴击倍率' },
    { id: 'm_breath', name: '龟息回气', tag: 'tough',   cost: 22, maxLv: 5, desc: '体能与架势自然恢复 +10%/级' },
    { id: 'm_deep',   name: '深水拖战', tag: 'tough',   cost: 26, maxLv: 5, desc: '第2/3回合伤害与减伤额外 +6%/级' }
  ];

  var GLOVES = [
    { id: 'g_basic', name: '黑胶训练套', cost: 0,    atk: 4,  postureDmg: 4,  crit: 0.00 },
    { id: 'g_pro',   name: '牛皮职业套', cost: 600,  atk: 10, postureDmg: 9,  crit: 0.04 },
    { id: 'g_gold',  name: '黑金冠军套', cost: 1800, atk: 18, postureDmg: 16, crit: 0.08 },
    { id: 'g_king',  name: '宗师霸王套', cost: 4200, atk: 28, postureDmg: 24, crit: 0.12 }
  ];

  var GUARDS = [
    { id: 'a_basic', name: '基础缠手带', cost: 0,    hp: 30,  dr: 0.03, reg: 0 },
    { id: 'a_pro',   name: '凯夫拉护肋', cost: 650,  hp: 85,  dr: 0.07, reg: 2 },
    { id: 'a_gold',  name: '黑金减震甲', cost: 1900, hp: 165, dr: 0.12, reg: 4 },
    { id: 'a_king',  name: '宗师护心铠', cost: 4500, hp: 270, dr: 0.17, reg: 6 }
  ];

  var REFORGE_AFFIXES = [
    { id: 'rf_break', name: '破架 +15%',   key: 'breakPct', val: 0.15 },
    { id: 'rf_crit',  name: '暴击 +8%',    key: 'critAdd',  val: 0.08 },
    { id: 'rf_stam',  name: '回体 +14%',   key: 'stamReg',  val: 0.14 },
    { id: 'rf_dr',    name: '减伤 +6%',    key: 'drAdd',    val: 0.06 },
    { id: 'rf_cnt',   name: '迎击伤 +20%', key: 'cntDmg',   val: 0.20 },
    { id: 'rf_jab',   name: '刺拳伤 +16%', key: 'jabDmg',   val: 0.16 }
  ];

  var ROUND_TACTICS = [
    { id: 't_body',   name: '瞄准肋部',   color: '#E07A5F', desc: '本回合每次命中额外削减对手 6 点体能' },
    { id: 't_rush',   name: '抢开局猛攻', color: '#D94F45', desc: '前 12 秒全伤害 +25%，体能消耗 +15%' },
    { id: 't_guard',  name: '稳守反击',   color: '#F7D782', desc: '精准格挡与摇闪窗口 +25%，迎击伤 +20%' },
    { id: 't_breath', name: '深呼吸回气', color: '#78C28D', desc: '立刻恢复 38% 体能、30 架势与 9% 血量' },
    { id: 't_break',  name: '针对破架',   color: '#E8C166', desc: '本回合对抱架目标的架势伤害 +45%' },
    { id: 't_press',  name: '压迫紧逼',   color: '#7EC8E3', desc: '攻速与连击压制 +18%，自身减伤 -10%' }
  ];

  var AFFIXES = [
    { id: 'af_crush',   cat: 'atk',  name: '重炮破架', desc: '重拳架势伤害 +40%' },
    { id: 'af_hook',    cat: 'atk',  name: '左勾专精', desc: '重拳冷却缩短且暴击 +15%' },
    { id: 'af_combo',   cat: 'atk',  name: '连击加速', desc: '连续命中加速出拳' },
    { id: 'af_rage',    cat: 'atk',  name: '残血狂暴', desc: '血量<35%时伤害 +30%' },
    { id: 'af_blitz',   cat: 'atk',  name: '开局猛扑', desc: '回合前10秒攻频大增' },
    { id: 'af_drain',   cat: 'atk',  name: '吸体刺拳', desc: '刺拳命中吸走玩家 6 点体能' },
    { id: 'af_wall',    cat: 'def',  name: '铜墙抱架', desc: '高频抱架且格挡减伤 +15%' },
    { id: 'af_chin',    cat: 'def',  name: '铁下巴',   desc: '受到暴击伤害降低 30%' },
    { id: 'af_slip',    cat: 'def',  name: '滑步闪避', desc: '18% 概率自动摇闪重拳' },
    { id: 'af_counter', cat: 'def',  name: '反击大师', desc: '格挡玩家重拳后立刻反打' },
    { id: 'af_stamina', cat: 'def',  name: '体能怪物', desc: '体能恢复 +45%，极少喘息' },
    { id: 'af_scale',   cat: 'def',  name: '越战越勇', desc: '每进下回合攻防 +12%' },
    { id: 'af_press',   cat: 'mech', name: '压迫近身', desc: '进攻欲望高，节奏极紧凑' },
    { id: 'af_kite',    cat: 'mech', name: '游走拉扯', desc: '偏爱高频刺拳点刺消耗' },
    { id: 'af_mind',    cat: 'mech', name: '心理施压', desc: '降低玩家 20% 自然回体' },
    { id: 'af_bounty',  cat: 'mech', name: '赏金猎手', desc: '强敌赏金与拳魂奖励翻倍' }
  ];

  var OPPONENTS_18 = [
    { id: 1,  name: '阿强·街区新秀',   title: '街区热身',   style: 'outboxer', skin: '#D9A77C', glove: '#C94B3B', band: '#E8C166', power: 1.00, gold: 180,  soul: 10, inf: 8  },
    { id: 2,  name: '铁柱·码头搬运',   title: '重拳学徒',   style: 'crusher',  skin: '#C48F65', glove: '#3B6E8C', band: '#D94F45', power: 1.15, gold: 220,  soul: 12, inf: 10 },
    { id: 3,  name: '小飞·滑步刺客',   title: '快拳新星',   style: 'outboxer', skin: '#E0B58E', glove: '#4D9078', band: '#7EC8E3', power: 1.32, gold: 270,  soul: 14, inf: 12 },
    { id: 4,  name: '老周·武馆靶师',   title: '反击教头',   style: 'counter',  skin: '#B8835B', glove: '#8C5E3C', band: '#F4ECE0', power: 1.50, gold: 320,  soul: 16, inf: 15 },
    { id: 5,  name: '大熊·健身房王',   title: '铁血门神',   style: 'ironchin', skin: '#C89268', glove: '#B84A39', band: '#E8C166', power: 1.70, gold: 400,  soul: 20, inf: 18 },
    { id: 6,  name: '毒蛇·左手诡拳',   title: '市赛八强',   style: 'counter',  skin: '#D6A37A', glove: '#6B4C8A', band: '#7EC8E3', power: 1.92, gold: 480,  soul: 24, inf: 22 },
    { id: 7,  name: '雷子·闪电刺拳',   title: '市赛四强',   style: 'outboxer', skin: '#DDA980', glove: '#2E7D9B', band: '#F7D782', power: 2.16, gold: 560,  soul: 28, inf: 26 },
    { id: 8,  name: '疯牛·拆迁重炮',   title: '市赛亚军',   style: 'crusher',  skin: '#B27C55', glove: '#B03A2E', band: '#D94F45', power: 2.42, gold: 660,  soul: 32, inf: 30 },
    { id: 9,  name: '陈锋·江南拳王',   title: '市级冠军',   style: 'counter',  skin: '#CFA076', glove: '#D4A03D', band: '#E8C166', power: 2.70, gold: 800,  soul: 38, inf: 36 },
    { id: 10, name: '黑豹·霓虹幽灵',   title: '省赛种子',   style: 'outboxer', skin: '#8D5B3E', glove: '#34495E', band: '#7EC8E3', power: 3.00, gold: 920,  soul: 42, inf: 42 },
    { id: 11, name: '泰坦·重装铁壁',   title: '省赛铁塔',   style: 'ironchin', skin: '#BA855E', glove: '#5D6D7E', band: '#78C28D', power: 3.35, gold: 1060, soul: 48, inf: 48 },
    { id: 12, name: '赤鬼·爆裂勾拳',   title: '省赛决赛',   style: 'crusher',  skin: '#C78A62', glove: '#C0392B', band: '#E8C166', power: 3.72, gold: 1220, soul: 54, inf: 55 },
    { id: 13, name: '冷月·宗师传人',   title: '全国八强',   style: 'counter',  skin: '#DEB38C', glove: '#2C5E7A', band: '#F4ECE0', power: 4.12, gold: 1400, soul: 62, inf: 64 },
    { id: 14, name: '飓风·无影连打',   title: '全国四强',   style: 'outboxer', skin: '#C9956C', glove: '#1F7A6E', band: '#7EC8E3', power: 4.55, gold: 1620, soul: 70, inf: 74 },
    { id: 15, name: '金刚·不坏之躯',   title: '全国亚军',   style: 'ironchin', skin: '#9F6B49', glove: '#9C6B28', band: '#F7D782', power: 5.02, gold: 1880, soul: 80, inf: 86 },
    { id: 16, name: '战神·红莲重锤',   title: '全国卫冕',   style: 'crusher',  skin: '#B97F58', glove: '#A93226', band: '#E8C166', power: 5.55, gold: 2200, soul: 92, inf: 100 },
    { id: 17, name: '影帝·拳商之巅',   title: '洲际王者',   style: 'counter',  skin: '#D4A57E', glove: '#2B2623', band: '#F7D782', power: 6.15, gold: 2600, soul: 108, inf: 120 },
    { id: 18, name: '黑金皇帝·霸主',   title: '黑金终极王', style: 'crusher',  skin: '#C49068', glove: '#E8C166', band: '#D94F45', power: 6.85, gold: 3400, soul: 140, inf: 160 }
  ];

  /* Phase 3 实装：4 大量级金腰带（通关 18 人自动获轻量级金腰带，随后可逐级升重冲击 P4P 全满贯） */
  var WEIGHT_CLASSES = [
    { id: 'wc_light',   idx: 0, name: '轻量级金腰带',   bossName: '轻量卫冕王·银狐',   power: 6.8,  windupMult: 0.96, heavyMult: 1.00, affixes: ['af_kite', 'af_slip'],      gold: 3000, soul: 120, inf: 120 },
    { id: 'wc_welter',  idx: 1, name: '次中量级金腰带', bossName: '次中霸主·雷霆手',   power: 8.6,  windupMult: 1.02, heavyMult: 1.15, affixes: ['af_counter', 'af_hook'],   gold: 4200, soul: 165, inf: 160 },
    { id: 'wc_middle',  idx: 2, name: '中量级金腰带',   bossName: '中量铁王·黑钢熊',   power: 10.8, windupMult: 1.08, heavyMult: 1.28, affixes: ['af_crush', 'af_wall'],     gold: 5600, soul: 215, inf: 210 },
    { id: 'wc_heavy',   idx: 3, name: '重量级金腰带',   bossName: '重量毁灭者·泰坦皇', power: 13.5, windupMult: 1.14, heavyMult: 1.42, affixes: ['af_crush', 'af_rage'],     gold: 7800, soul: 300, inf: 300 }
  ];

  /* Phase 3 实装：6 大主题商圈踢馆争霸（攻克后永久提供商业创收与影响力光环） */
  var DISTRICTS = [
    { id: 'dist_street',  name: '暗巷地下拳场', boss: '刀疤阿虎',   style: 'crusher',  power: 3.4, affixes: ['af_blitz', 'af_press'],   bonusPct: 0.08, gold: 1200, soul: 55,  inf: 45,  desc: '攻克后商业团课创收 +8%' },
    { id: 'dist_fit',     name: '网红流量拳馆', boss: '流量一哥·K', style: 'outboxer', power: 4.6, affixes: ['af_kite', 'af_bounty'],   bonusPct: 0.10, gold: 1800, soul: 70,  inf: 65,  desc: '攻克后商业团课创收 +10%' },
    { id: 'dist_wing',    name: '咏春寸劲堂',   boss: '叶师兄',     style: 'counter',  power: 6.0, affixes: ['af_counter', 'af_slip'],  bonusPct: 0.10, gold: 2400, soul: 95,  inf: 85,  desc: '攻克后商业团课创收 +10%' },
    { id: 'dist_muay',    name: '铁肘泰拳馆',   boss: '暹罗猛象',   style: 'ironchin', power: 7.8, affixes: ['af_crush', 'af_chin'],    bonusPct: 0.12, gold: 3200, soul: 125, inf: 110, desc: '攻克后商业团课创收 +12%' },
    { id: 'dist_olympic', name: '奥运青训基地', boss: '国手教头',   style: 'outboxer', power: 9.8, affixes: ['af_stamina', 'af_combo'], bonusPct: 0.14, gold: 4400, soul: 165, inf: 145, desc: '攻克后商业团课创收 +14%' },
    { id: 'dist_corp',    name: '黑金卫冕财团', boss: '金腰带教父', style: 'crusher',  power: 12.2,affixes: ['af_scale', 'af_wall'],    bonusPct: 0.18, gold: 6500, soul: 240, inf: 220, desc: '攻克后商业团课创收 +18%' }
  ];

  /* Phase 4 实装：4 套纯离线日期种子「每周主题杯」（按自然周自动轮换，全服同周同规则） */
  var WEEKLY_CUPS = [
    { id: 'cup_noguard',  name: '铁拳无盾周',   rule: '双方禁用抱架！全靠摇闪迎击与进攻压制', noGuard: true,  stamMult: 1.15, critMult: 1.0, breakMult: 1.0 },
    { id: 'cup_blitz',    name: '闪电快打周',   rule: '每回合仅 30 秒，双方体能恢复翻倍！',   noGuard: false, stamMult: 2.00, critMult: 1.0, breakMult: 1.0, roundSec: 30 },
    { id: 'cup_crit',     name: '致命洞察周',   rule: '精准摇闪与暴击伤害大幅飙升，一拳定生死！', noGuard: false, stamMult: 1.00, critMult: 1.35, breakMult: 1.0 },
    { id: 'cup_breaker',  name: '破架风暴周',   rule: '双方架势承伤翻倍，猛攻破架即刻秒杀！', noGuard: false, stamMult: 1.10, critMult: 1.0, breakMult: 1.85 }
  ];

  var FACILITIES = [
    { id: 'ring',  name: '黑金主赛擂台', maxLv: 10, baseCost: 450, step: 1.48, desc: '比赛奖金 +12%/级，高阶赛事准入' },
    { id: 'rehab', name: '运动康复中心', maxLv: 10, baseCost: 420, step: 1.45, desc: '降低疲劳积累并加速赛后恢复' },
    { id: 'camp',  name: '专项特训区',   maxLv: 10, baseCost: 480, step: 1.50, desc: '每次特训属性收益 +14%/级' },
    { id: 'biz',   name: '商业教学运营', maxLv: 10, baseCost: 400, step: 1.44, desc: '课程与副业创收 +16%/级（联动影响力）' }
  ];

  /* 完整的 8 个经营随机周事件（含疲劳/伤病真实联动） */
  var WEEKLY_EVENTS = [
    {
      id: 'ev_influencer', title: '网红带团队砸场踢馆',
      body: '百万粉丝健身网红扛着补光灯冲进黑金拳馆，扬言三回合打穿你的招牌！',
      choices: [
        { label: '立刻上台教做人（进实战踢馆）', kind: 'fight_invader', hint: '赢：影响力+45 · 拳魂+35' },
        { label: '签商业表演赛合同', kind: 'biz_deal', gold: 520, inf: 14, hint: '稳拿 +520 金币 · 影响力 +14' },
        { label: '闭门专注魔鬼特训', kind: 'train_boost', stat: 'iq', val: 3, hint: '拳商 +3，稳健发育' }
      ]
    },
    {
      id: 'ev_wrist', title: '高强度训练·手腕劳损',
      body: '连续沙袋重击让主手腕隐隐发酸，下场大赛就在眼前。',
      choices: [
        { label: '康复中心理疗休养（清空疲劳）', kind: 'heal_safe', gold: -180, stat: 'sta', val: 2, hint: '花180金：清零疲劳 · 耐力+2' },
        { label: '缠双层绷带硬练技术', kind: 'risk_train', stat: 'tec', val: 4, fatigue: 22, hint: '技巧 +4，疲劳度 +22' },
        { label: '改做脚步与拳商复盘', kind: 'train_boost', stat: 'spd', val: 2, hint: '零风险：速度 +2' }
      ]
    },
    {
      id: 'ev_sponsor', title: '黑金运动品牌对赌赞助',
      body: '品牌方看中你的拳馆声望，愿出重金签一场对赌协议。',
      choices: [
        { label: '签下豪赌（收预付款，拼连胜）', kind: 'sponsor_bet', gold: 900, soul: 24, hint: '+900金 +24魂（下场输则扣影响力）' },
        { label: '拿稳健基础代言费', kind: 'biz_deal', gold: 420, inf: 10, hint: '+420金 · 影响力+10' },
        { label: '只要一批顶配护具研发券', kind: 'soul_gain', soul: 32, hint: '+32 拳魂（加速秘籍突破）' }
      ]
    },
    {
      id: 'ev_coach', title: '隐退老靶师登门切磋',
      body: '一位曾带出过洲际冠军的老靶师路过，愿意指点你一节私教课。',
      choices: [
        { label: '请教重炮发力（花 300 金币）', kind: 'paid_train', gold: -300, stat: 'str', val: 5, hint: '力量 +5' },
        { label: '请教摇闪步法（花 300 金币）', kind: 'paid_train', gold: -300, stat: 'tec', val: 5, hint: '技巧 +5' },
        { label: '切磋拳理免费交流', kind: 'train_boost', stat: 'iq', val: 3, hint: '零花费：拳商 +3' }
      ]
    },
    {
      id: 'ev_media', title: '拳击栏目专访邀约',
      body: '体育短视频团队想拍一期《黑金拳馆的一天》。',
      choices: [
        { label: '大方展示训练与擂台', kind: 'biz_deal', gold: 320, inf: 28, hint: '影响力 +28 · 金币 +320' },
        { label: '顺带招收体验课学员', kind: 'biz_deal', gold: 680, inf: 8, hint: '金币 +680 · 影响力 +8' },
        { label: '婉拒采访专心练体能', kind: 'train_boost', stat: 'sta', val: 3, hint: '耐力 +3' }
      ]
    },
    {
      id: 'ev_underground', title: '暗巷高额赏金约战',
      body: '有人递来一张黑金战帖，点名要和你的拳手打一场无护具热身赛。',
      choices: [
        { label: '接下战帖进擂台硬刚', kind: 'fight_invader', hint: '赢：高额金币 + 拳魂 + 影响力' },
        { label: '让梯队弟子去攒实战经验', kind: 'disciple_xp', soul: 18, gold: 260, hint: '全弟子全属性+2 · +260金 +18魂' },
        { label: '拒绝地下黑拳保口碑', kind: 'biz_deal', gold: 120, inf: 18, hint: '影响力 +18 · 金币 +120' }
      ]
    },
    {
      id: 'ev_cutweight', title: '赛前脱水降重危机',
      body: '距离称重只剩 12 小时，体重还超了 1.5 公斤，队医建议稳妥处理。',
      choices: [
        { label: '专业营养师科学脱水（花 220 金）', kind: 'heal_safe', gold: -220, stat: 'spd', val: 3, hint: '花220金：清疲劳 · 速度+3' },
        { label: '穿暴汗服硬蒸桑拿', kind: 'risk_train', stat: 'str', val: 4, fatigue: 24, hint: '力量 +4，但疲劳度 +24' },
        { label: '顺势增肌打扎实对抗', kind: 'train_boost', stat: 'sta', val: 3, hint: '稳健：耐力 +3' }
      ]
    },
    {
      id: 'ev_gala', title: '自办黑金商业邀请赛机会',
      body: '本地体育馆周末有空档，你可以押一笔场地费自办一场黑金主赛卖门票！',
      choices: [
        { label: '投 500 金办大型商业主赛', kind: 'host_gala', gold: -500, hint: '按当前影响力大赚门票分成 + 影响力' },
        { label: '办小型公益青少年拳击课', kind: 'biz_deal', gold: 180, inf: 34, hint: '口碑爆棚：影响力 +34 · +180金' },
        { label: '把场地让给弟子打交流赛', kind: 'disciple_xp', soul: 24, gold: 150, hint: '全弟子全属性+2 · +24拳魂' }
      ]
    }
  ];

  var DISCIPLE_TRAITS = [
    { id: 'tr_power',  name: '天生重炮', desc: '力量成长 +20%' },
    { id: 'tr_flash',  name: '疾风步频', desc: '速度成长 +20%' },
    { id: 'tr_brain',  name: '擂台智将', desc: '拳商与技巧 +15%' },
    { id: 'tr_star',   name: '吸粉体质', desc: '打垫场与团课创收 +35%' },
    { id: 'tr_clutch', name: '大赛心脏', desc: '冠军战/无尽赛全伤 +12%' }
  ];

  /* 8 项高难里程碑成就（实时检测并永久奖励拳魂） */
  var ACHIEVEMENTS = [
    { id: 'ach_r1ko',     name: '一回合闪电 KO',   soul: 35, desc: '任意比赛第 1 回合 KO 对手' },
    { id: 'ach_comeback', name: '绝境丝血翻盘',   soul: 45, desc: '血量低于 20% 反杀获胜' },
    { id: 'ach_hall',     name: '初登黑金名人堂', soul: 60, desc: '通关 18 位原版主线对手' },
    { id: 'ach_endless5', name: '无尽职业五连冠', soul: 70, desc: '无尽职业联赛打通第 5 阶' },
    { id: 'ach_grand',    name: '四量级全满贯',   soul: 120,desc: '集齐轻量/次中/中量/重量 4 条金腰带' },
    { id: 'ach_city',     name: '全城商圈制霸',   soul: 120,desc: '攻克全部 6 大主题对手拳馆' },
    { id: 'ach_gen2',     name: '宗师薪火相传',   soul: 65, desc: '完成至少 1 次名人堂退役立碑换代' },
    { id: 'ach_cup',      name: '主题周赛冠军',   soul: 55, desc: '赢下 1 场每周限定主题杯赛' }
  ];

  function getStyleDef(id) {
    for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i];
    return STYLES[0];
  }
  function getManualDef(id) {
    for (var i = 0; i < MANUALS.length; i++) if (MANUALS[i].id === id) return MANUALS[i];
    return null;
  }
  function getAffixDef(id) {
    for (var i = 0; i < AFFIXES.length; i++) if (AFFIXES[i].id === id) return AFFIXES[i];
    return null;
  }
  function getFacilityDef(id) {
    for (var i = 0; i < FACILITIES.length; i++) if (FACILITIES[i].id === id) return FACILITIES[i];
    return null;
  }
  function getCurrentWeeklyCup() {
    var weekNo = Math.floor(Date.now() / (7 * 86400 * 1000));
    return WEEKLY_CUPS[Math.abs(weekNo) % WEEKLY_CUPS.length];
  }

  global.BGConfig = {
    SAVE_VERSION: SAVE_VERSION,
    PAL: PAL,
    STYLES: STYLES,
    MANUALS: MANUALS,
    GLOVES: GLOVES,
    GUARDS: GUARDS,
    REFORGE_AFFIXES: REFORGE_AFFIXES,
    ROUND_TACTICS: ROUND_TACTICS,
    AFFIXES: AFFIXES,
    OPPONENTS_18: OPPONENTS_18,
    WEIGHT_CLASSES: WEIGHT_CLASSES,
    DISTRICTS: DISTRICTS,
    WEEKLY_CUPS: WEEKLY_CUPS,
    FACILITIES: FACILITIES,
    WEEKLY_EVENTS: WEEKLY_EVENTS,
    DISCIPLE_TRAITS: DISCIPLE_TRAITS,
    ACHIEVEMENTS: ACHIEVEMENTS,
    getStyleDef: getStyleDef,
    getManualDef: getManualDef,
    getAffixDef: getAffixDef,
    getFacilityDef: getFacilityDef,
    getCurrentWeeklyCup: getCurrentWeeklyCup
  };
})(typeof window !== 'undefined' ? window : globalThis);
