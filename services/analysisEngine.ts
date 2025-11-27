
import { Question, QuestionType } from '../types';

/**
 * 格式化辅助函数
 */
const fmtP = (n: number) => (n * 100).toFixed(1) + '%';
const fmtN = (n: number) => n.toLocaleString();

/**
 * 寻找最接近的分数 (例如 16.7% -> 1/6)
 */
const findFraction = (rate: number): { str: string, val: number, n: number } | null => {
  const fractions = [
    { n: 2, v: 0.5 }, { n: 3, v: 0.333 }, { n: 4, v: 0.25 }, { n: 5, v: 0.2 },
    { n: 6, v: 0.167 }, { n: 7, v: 0.143 }, { n: 8, v: 0.125 }, { n: 9, v: 0.111 },
    { n: 10, v: 0.1 }, { n: 11, v: 0.091 }, { n: 12, v: 0.083 }, { n: 13, v: 0.077 },
    { n: 14, v: 0.071 }, { n: 15, v: 0.067 }, { n: 16, v: 0.0625 }
  ];
  
  let best = null;
  let minDiff = 0.015; // 误差容忍度

  for (const f of fractions) {
    if (Math.abs(rate - f.v) < minDiff) {
      best = { str: `1/${f.n}`, val: f.v, n: f.n };
      minDiff = Math.abs(rate - f.v);
    }
  }
  return best;
};

export const generateAnalysis = (question: Question): string => {
  const { type, data, options, correctIndex } = question;
  const correctAns = options[correctIndex];

  let analysis = "";

  switch (type) {
    case QuestionType.GROWTH_RATE: {
      // data: { base, current }
      const diff = data.current - data.base;
      analysis += `【题目数据】基期 ${data.base}，现期 ${data.current}。\n`;
      analysis += `【常规解法】增长率 = (现期 - 基期) / 基期 = ${diff} / ${data.base}。\n`;
      
      // 截位直除逻辑
      const baseStr = data.base.toString();
      const divStr = baseStr.substring(0, 3);
      analysis += `【估算技巧】截位直除法：将分母截取前三位 ${divStr} 进行试除。\n`;
      analysis += `🚀 秒杀技巧：观察选项差距。${diff} ÷ ${Number(divStr)/100} ≈ ${correctAns}。`;
      break;
    }

    case QuestionType.GROWTH_AMOUNT: {
      // data: { current, rate, growthAmt }
      const nVal = findFraction(data.rate);
      analysis += `【题目数据】现期 ${data.current}，增长率 ${fmtP(data.rate)}。\n`;
      analysis += `【常规解法】增长量 = 现期 × r / (1+r)。计算量较大。\n`;
      
      if (nVal) {
        analysis += `🚀 秒杀技巧 (N+1法则)：\n`;
        analysis += `观察增长率 ${fmtP(data.rate)} ≈ ${nVal.str}。\n`;
        analysis += `则增长量 ≈ 现期 / (N+1) = ${data.current} / ${nVal.n + 1} ≈ ${(data.current / (nVal.n + 1)).toFixed(0)}。\n`;
        analysis += `此方法最快，无需通分计算。`;
      } else {
        analysis += `🚀 秒杀技巧 (特征值法)：\n`;
        analysis += `将 r 近似为 ${data.rate.toFixed(2)}，公式转化为 现期 / (1/r + 1)。\n`;
        analysis += `即 ${data.current} / ${(1/data.rate + 1).toFixed(1)} ≈ ${correctAns}。`;
      }
      break;
    }

    case QuestionType.AVERAGE_5: {
      // data: { nums: [] }
      const nums = data.nums as number[];
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const baseObj = Math.round((min + max) / 2 / 10) * 10; // 选一个整十数作为基准
      
      analysis += `【题目数据】${nums.join(', ')}。\n`;
      analysis += `【常规解法】全部加和除以5。计算量大，易错。\n`;
      
      let sumDiff = 0;
      const diffs = nums.map(n => {
        const d = n - baseObj;
        sumDiff += d;
        return d;
      });
      
      analysis += `🚀 秒杀技巧 (基准数法)：\n`;
      analysis += `1. 设定基准数 ${baseObj}。\n`;
      analysis += `2. 计算各数与基准数的差：${diffs.join(', ')}。\n`;
      analysis += `3. 差之和为 ${sumDiff}，平均差 = ${sumDiff}/5 = ${(sumDiff/5).toFixed(1)}。\n`;
      analysis += `4. 最终平均数 = ${baseObj} + ${(sumDiff/5).toFixed(1)} = ${correctAns}。`;
      break;
    }

    case QuestionType.AVG_GROWTH_RATE: {
      // data: { a (numerator rate), b (denominator rate) }
      const r = (data.a - data.b) / (1 + data.b);
      analysis += `【题目数据】总量增速 a=${fmtP(data.a)}，份数增速 b=${fmtP(data.b)}。\n`;
      analysis += `【公式回顾】平均数增长率 r = (a - b) / (1 + b)。\n`;
      analysis += `【常规解法】代入公式计算 (${(data.a - data.b).toFixed(3)}) / ${(1 + data.b).toFixed(2)}。\n`;
      
      analysis += `🚀 秒杀技巧：\n`;
      analysis += `1. 先看分子 (a - b) = ${fmtP(data.a - data.b)}。\n`;
      if (Math.abs(data.b) < 0.05) {
         analysis += `2. 由于分母 (1+b) ≈ 1，结果应略小于 ${fmtP(data.a - data.b)} (若b为正)。\n`;
      } else {
         analysis += `2. 结果比 ${fmtP(data.a - data.b)} 略小 (因为除以了1.x)。\n`;
      }
      analysis += `直接观察选项中略小于 ${fmtP(data.a - data.b)} 的数值即可锁定 ${correctAns}。`;
      break;
    }

    case QuestionType.BASE_PROPORTION: {
      // data: { A_current, B_current, a_rate, b_rate }
      const curProp = data.A_current / data.B_current;
      analysis += `【题目数据】部分A ${data.A_current}(${fmtP(data.a_rate)})，整体B ${data.B_current}(${fmtP(data.b_rate)})。\n`;
      analysis += `【公式回顾】基期比重 = (A/B) × (1+b)/(1+a)。\n`;
      
      analysis += `🚀 秒杀技巧：\n`;
      analysis += `1. 先算现期比重 A/B ≈ ${(data.A_current/100).toFixed(0)} / ${(data.B_current/100).toFixed(0)} ≈ ${fmtP(curProp)}。\n`;
      analysis += `2. 判方向：因为 a(${fmtP(data.a_rate)}) ${data.a_rate > data.b_rate ? '>' : '<'} b(${fmtP(data.b_rate)})，\n`;
      analysis += `   所以基期比重应 ${data.a_rate > data.b_rate ? '小于' : '大于'} 现期比重。\n`;
      analysis += `3. 结合选项，选择与 ${fmtP(curProp)} 接近但${data.a_rate > data.b_rate ? '小' : '大'}一点的值。\n`;
      analysis += `   正确答案是 ${correctAns}。`;
      break;
    }

    case QuestionType.MIXED_GROWTH: {
      // data: { BaseA, BaseB, r1, r2 }
      analysis += `【题目数据】部分A基数 ${data.BaseA}(${fmtP(data.r1)})，部分B基数 ${data.BaseB}(${fmtP(data.r2)})。\n`;
      analysis += `【常规解法】十字交叉法或线段法。\n`;
      
      const ratio = data.BaseA / data.BaseB;
      analysis += `🚀 秒杀技巧 (线段法/杠杆原理)：\n`;
      analysis += `1. 混合增长率一定介于 ${fmtP(Math.min(data.r1, data.r2))} 和 ${fmtP(Math.max(data.r1, data.r2))} 之间。\n`;
      analysis += `2. 偏向基数大的一方。因为 A(${data.BaseA}) ${data.BaseA > data.BaseB ? '>' : '<'} B(${data.BaseB})，所以结果偏向 ${data.BaseA > data.BaseB ? 'A' : 'B'} 的增速。\n`;
      analysis += `3. 距离比等于量之反比。距离比 ≈ 1:${ratio.toFixed(1)}。\n`;
      analysis += `   正确答案 ${correctAns} 符合偏向规律。`;
      break;
    }

    case QuestionType.INTERVAL_GROWTH: {
      // data: { r1, r2 }
      const sum = data.r1 + data.r2;
      const prod = data.r1 * data.r2;
      analysis += `【题目数据】r1=${fmtP(data.r1)}, r2=${fmtP(data.r2)}。\n`;
      analysis += `【公式回顾】R = r1 + r2 + r1×r2。\n`;
      analysis += `🚀 秒杀技巧：\n`;
      analysis += `1. 先算和：${fmtP(sum)}。\n`;
      analysis += `2. 再算积：${(data.r1*100).toFixed(1)} × ${(data.r2*100).toFixed(1)} ÷ 100 = ${fmtP(prod)}。\n`;
      analysis += `3. 结果 = ${fmtP(sum)} + ${fmtP(prod)} = ${correctAns}。\n`;
      analysis += `   注意：r1×r2 往往很小，可以先看和，再略微调大一点点即可。`;
      break;
    }

    case QuestionType.FRACTION_COMPARE: {
      // data: { a1, b1, a2, b2 }
      analysis += `【题目数据】A = ${data.a1}/${data.b1}, B = ${data.a2}/${data.b2}。\n`;
      
      // 差分法判断
      const da = data.a2 - data.a1;
      const db = data.b2 - data.b1;
      
      analysis += `🚀 秒杀技巧 (首选直除，次选差分)：\n`;
      analysis += `方法一（直除首位）：\n`;
      analysis += `   A ≈ ${String(data.a1).substring(0,2)} / ${String(data.b1).substring(0,2)} ... \n`;
      analysis += `   B ≈ ${String(data.a2).substring(0,2)} / ${String(data.b2).substring(0,2)} ... \n`;
      
      if (Math.abs(da) > 0 && Math.abs(db) > 0) {
         analysis += `方法二（差分法）：\n`;
         analysis += `   分子差 ${da}，分母差 ${db}。\n`;
         analysis += `   比较 差分数 ${da}/${db} 与 原分数（小分子/小分母）的大小关系即可判断趋势。\n`;
      }
      
      analysis += `   结论：${correctAns}。`;
      break;
    }
    
    default:
      analysis = "暂无特定解析技巧，建议直接计算。";
  }

  return analysis;
};
