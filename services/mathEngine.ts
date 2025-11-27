
import { Question, QuestionType } from '../types';

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randomFloat = (min: number, max: number, decimals: number = 2) => parseFloat((Math.random() * (max - min) + min).toFixed(decimals));

const formatNumber = (num: number, decimals: number = 0) => num.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
const formatPercent = (num: number, decimals: number = 1) => `${(num * 100).toFixed(decimals)}%`;

export const generateQuestion = (type: QuestionType): Question => {
  const id = Math.random().toString(36).substr(2, 9);
  
  switch (type) {
    case QuestionType.GROWTH_RATE: {
      // 增长率 = (现期 - 基期) / 基期
      const base = randomInt(1000, 9000);
      const rate = randomFloat(0.05, 0.45, 3);
      const current = Math.round(base * (1 + rate));
      const trueRate = (current - base) / base;
      
      const prompt = `基期: ${base}, 现期: ${current}。求增长率？`;
      const correct = formatPercent(trueRate);
      
      const options = [
        correct,
        formatPercent(trueRate + 0.023),
        formatPercent(trueRate - 0.015),
        formatPercent(trueRate * 1.1)
      ];
      
      return createQuestionObj(id, type, prompt, {base, current}, shuffle(options, correct));
    }

    case QuestionType.GROWTH_AMOUNT: {
      // 增长量 = 现期 * r / (1+r) (N+1法则等)
      const base = randomInt(2000, 15000);
      const rate = randomFloat(0.1, 0.3, 3); // 10% - 30%
      const current = Math.round(base * (1 + rate));
      const growthAmt = current - base;
      
      const prompt = `现期: ${current}, 增长率: ${formatPercent(rate)}。求增长量？`;
      const correct = growthAmt.toFixed(0);
      
      const options = [
        correct,
        (growthAmt * 1.15).toFixed(0),
        (growthAmt * 0.85).toFixed(0),
        (growthAmt + randomInt(50, 150) * (Math.random() > 0.5 ? 1 : -1)).toFixed(0)
      ];
      return createQuestionObj(id, type, prompt, {current, rate, growthAmt}, shuffle(options, correct));
    }

    case QuestionType.AVERAGE_5: {
      // 5个数字求平均
      const center = randomInt(300, 800);
      const nums = Array.from({ length: 5 }, () => center + randomInt(-40, 40));
      const sum = nums.reduce((a, b) => a + b, 0);
      const avg = sum / 5;
      
      const prompt = `求平均数: ${nums.join(', ')}`;
      const correct = avg.toFixed(1);
      
      const options = [
        correct,
        (avg + randomInt(2, 8)).toFixed(1),
        (avg - randomInt(2, 8)).toFixed(1),
        (avg + 0.5).toFixed(1)
      ];
      return createQuestionObj(id, type, prompt, {nums}, shuffle(options, correct));
    }

    case QuestionType.AVG_GROWTH_RATE: {
      // 平均数增长率 = (a - b) / (1 + b)
      // a: 分子增长率, b: 分母增长率
      const b = randomFloat(0.05, 0.15, 3);
      const a = b + randomFloat(0.02, 0.10, 3); // a usually > b for increase
      
      const result = (a - b) / (1 + b);
      
      const prompt = `总量增长率 ${formatPercent(a)}, 份数增长率 ${formatPercent(b)}。求平均数增长率？`;
      const correct = formatPercent(result, 2);
      
      const options = [
        correct,
        formatPercent(a - b, 2), // 常见错误：直接相减
        formatPercent((a - b) / (1 + a), 2), // 分母错
        formatPercent(result + 0.02, 2)
      ];
      return createQuestionObj(id, type, prompt, {a, b}, shuffle(options, correct));
    }

    case QuestionType.BASE_PROPORTION: {
      // 基期比重 = (A/B) * ((1+b)/(1+a))
      const B_current = randomInt(5000, 20000); // 整体现期
      const A_current = Math.round(B_current * randomFloat(0.2, 0.6, 2)); // 部分现期
      
      const a_rate = randomFloat(0.1, 0.25, 3); // 部分增速
      const b_rate = randomFloat(0.05, 0.15, 3); // 整体增速
      
      const currentProp = A_current / B_current;
      const baseProp = currentProp * ((1 + b_rate) / (1 + a_rate));
      
      const prompt = `部分现期 ${A_current} (增速${formatPercent(a_rate)}), 整体现期 ${B_current} (增速${formatPercent(b_rate)})。求基期比重？`;
      const correct = formatPercent(baseProp, 1);
      
      const options = [
        correct,
        formatPercent(currentProp, 1), // 现期比重作为干扰
        formatPercent(baseProp * 1.1, 1),
        formatPercent(baseProp * 0.9, 1)
      ];
      return createQuestionObj(id, type, prompt, {A_current, B_current, a_rate, b_rate}, shuffle(options, correct));
    }

    case QuestionType.MIXED_GROWTH: {
       // 混合增长率 - 十字交叉或线段法
       const BaseA = randomInt(100, 500);
       const BaseB = randomInt(100, 500);
       const r1 = randomFloat(0.1, 0.2, 2);
       const r2 = randomFloat(-0.05, 0.05, 2); 
       
       const totalBase = BaseA + BaseB;
       const totalNew = BaseA*(1+r1) + BaseB*(1+r2);
       const mixRate = (totalNew - totalBase) / totalBase;
       
       const prompt = `A部分基数${BaseA}(增速${formatPercent(r1)}), B部分基数${BaseB}(增速${formatPercent(r2)})。求混合增长率？`;
       const correct = formatPercent(mixRate, 1);
       
       const avgRate = (r1 + r2) / 2;
       const options = [
           correct,
           formatPercent(avgRate, 1),
           formatPercent(mixRate + 0.02, 1),
           formatPercent(mixRate - 0.02, 1)
       ];
       return createQuestionObj(id, type, prompt, {BaseA, BaseB, r1, r2}, shuffle(options, correct));
    }

    case QuestionType.INTERVAL_GROWTH: {
       // 间隔增长率 R = r1 + r2 + r1*r2
       const r1 = randomFloat(0.05, 0.20, 2);
       const r2 = randomFloat(0.05, 0.20, 2);
       const combined = r1 + r2 + (r1 * r2);
       
       const prompt = `第二年增速: ${formatPercent(r1)}, 第三年增速: ${formatPercent(r2)}。求间隔增长率？`;
       const correct = formatPercent(combined, 2);
       
       const options = [
           correct,
           formatPercent(r1 + r2, 2),
           formatPercent(combined + 0.03, 2),
           formatPercent(combined - 0.01, 2)
       ];
       return createQuestionObj(id, type, prompt, {r1, r2}, shuffle(options, correct));
    }

    case QuestionType.FRACTION_COMPARE: {
        // 分数比较
        const a1 = randomInt(1000, 9000);
        const b1 = randomInt(10000, 50000);
        const v1 = a1/b1;

        const factor = randomFloat(0.92, 1.08, 3);
        let a2 = Math.round(a1 * factor); 
        let b2 = Math.round(b1 * factor);
        if (b2 === 0) b2 = 1;
        
        if (Math.abs(v1 - a2/b2) < 0.0001) a2 += 50;

        const v2 = a2/b2;
        const prompt = `比较大小: A = ${a1}/${b1}, B = ${a2}/${b2}`;
        const correct = v1 > v2 ? "A > B" : "A < B";
        
        const finalOptions = ["A > B", "A < B", "A = B", "无法判断"];

        return createQuestionObj(id, type, prompt, {a1, b1, a2, b2}, {options: finalOptions, correctIndex: finalOptions.indexOf(correct)});
    }
    
    default: {
        return generateQuestion(QuestionType.GROWTH_RATE);
    }
  }
};

function createQuestionObj(id: string, type: QuestionType, prompt: string, data: any, optionsObj: {options: string[], correctIndex: number}): Question {
    return {
        id,
        type,
        prompt,
        data,
        options: optionsObj.options,
        correctIndex: optionsObj.correctIndex
    };
}

function shuffle(options: string[], correct: string): {options: string[], correctIndex: number} {
    const unique = Array.from(new Set(options));
    if (!unique.includes(correct)) unique[0] = correct;
    
    while(unique.length < 4) {
        const baseVal = parseFloat(correct.replace('%', ''));
        const noise = (Math.random() - 0.5) * (baseVal * 0.2); 
        let newVal = baseVal + noise;
        if (correct.includes('%')) {
            unique.push(newVal.toFixed(correct.split('.')[1]?.replace('%', '').length || 1) + '%');
        } else {
            unique.push(newVal.toFixed(correct.split('.')[1]?.length || 0));
        }
    }
    
    const finalOpts = unique.slice(0, 4).sort(() => Math.random() - 0.5);
    return {
        options: finalOpts,
        correctIndex: finalOpts.indexOf(correct)
    };
}
