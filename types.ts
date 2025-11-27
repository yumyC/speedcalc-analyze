
export enum QuestionType {
  GROWTH_AMOUNT = '增长量',
  GROWTH_RATE = '增长率',
  AVERAGE_5 = '5个数字平均数',
  AVG_GROWTH_RATE = '平均数的增长率',
  BASE_PROPORTION = '基期比重',
  MIXED_GROWTH = '混合增长率',
  INTERVAL_GROWTH = '间隔增长率',
  FRACTION_COMPARE = '分数比较',
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string; // 显示的文本或数字
  data: any; // 用于解析引擎的原始数据
  options: string[];
  correctIndex: number;
}

export interface AnswerRecord {
  questionId: string;
  question: Question;
  selectedOptionIndex: number;
  isCorrect: boolean;
  timeTakenMs: number; // 该题累计耗时
  timestamp: number;
}

export interface SessionConfig {
  batchSize: number | 'custom';
  customSize?: number;
  selectedTypes: QuestionType[];
  // Removed autoAiAnalysis
}

export interface WrongQuestion extends AnswerRecord {
  analysis?: string; // 本地生成的解析
  userNotes?: string;
}
