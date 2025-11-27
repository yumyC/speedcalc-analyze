
import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, Clock, BarChart2, BookOpen, Settings, ChevronRight, ChevronLeft,
  CheckCircle, XCircle, RefreshCw, Zap, ArrowLeft, Filter, Check, Sparkles, Send
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts';

import { Question, QuestionType, SessionConfig, AnswerRecord, WrongQuestion } from './types';
import { generateQuestion } from './services/mathEngine';
import { generateAnalysis } from './services/analysisEngine';

// --- Constants & Utilities ---
const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6'];

// --- Components ---

// 1. Home Screen
const HomeScreen: React.FC<{ onStart: (config: SessionConfig) => void, onOpenWrongBook: () => void }> = ({ onStart, onOpenWrongBook }) => {
  const [count, setCount] = useState<number | 'custom'>(10);
  const [customVal, setCustomVal] = useState(20);
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>(Object.values(QuestionType));

  const toggleType = (type: QuestionType) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const selectAll = () => setSelectedTypes(Object.values(QuestionType));
  const deselectAll = () => setSelectedTypes([]);

  const handleStart = () => {
    if (selectedTypes.length === 0) return;
    onStart({ 
      batchSize: count === 'custom' ? customVal : count, 
      selectedTypes
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 max-w-lg mx-auto animate-fade-in bg-slate-50">
      <div className="mb-6 text-center mt-8">
        <h1 className="text-3xl font-bold text-slate-800 mb-1 tracking-tight">资料分析 · 闪电速算</h1>
        <p className="text-slate-500 text-xs font-medium uppercase tracking-widest">Data Analysis Speed Training</p>
      </div>

      <div className="w-full bg-white rounded-2xl shadow-xl p-6 mb-4 border border-slate-100">
        {/* 题量设置 */}
        <h2 className="text-sm font-bold text-slate-700 mb-3 flex items-center uppercase tracking-wide">
          <Settings className="w-4 h-4 mr-2 text-primary-500" /> 
          每组题量
        </h2>
        
        <div className="grid grid-cols-4 gap-2 mb-6">
          {[5, 10, 15].map((num) => (
            <button
              key={num}
              onClick={() => setCount(num)}
              className={`py-2 rounded-lg font-bold transition-all text-sm ${
                count === num 
                ? 'bg-slate-800 text-white shadow-md' 
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {num}题
            </button>
          ))}
           <label className={`flex items-center justify-center px-1 rounded-lg border-2 cursor-pointer transition-colors text-sm ${count === 'custom' ? 'border-primary-500 bg-primary-50' : 'border-transparent bg-slate-100'}`} onClick={() => setCount('custom')}>
              <span className="mr-1 text-slate-600 font-bold">自定义</span>
              <input 
                type="number" 
                min="1" 
                max="50" 
                value={customVal}
                onChange={(e) => setCustomVal(parseInt(e.target.value) || 1)}
                className="w-10 p-0 text-center bg-transparent font-bold text-slate-800 focus:outline-none"
              />
           </label>
        </div>

        {/* 模块选择 */}
        <div className="flex justify-between items-end mb-3">
            <h2 className="text-sm font-bold text-slate-700 flex items-center uppercase tracking-wide">
            <Filter className="w-4 h-4 mr-2 text-primary-500" /> 
            训练模块
            </h2>
            <div className="text-xs space-x-3 text-primary-600 font-medium">
                <button onClick={selectAll} className="hover:underline">全选</button>
                <button onClick={deselectAll} className="hover:underline">清空</button>
            </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6">
            {Object.values(QuestionType).map((type) => {
                const isSelected = selectedTypes.includes(type);
                return (
                    <button
                        key={type}
                        onClick={() => toggleType(type)}
                        className={`px-3 py-2 rounded-lg text-sm text-left flex items-center justify-between transition-all border ${
                            isSelected 
                            ? 'bg-primary-50 border-primary-200 text-primary-800 font-semibold' 
                            : 'bg-white border-slate-100 text-slate-500 hover:bg-slate-50'
                        }`}
                    >
                        {type}
                        {isSelected && <Check className="w-3 h-3 text-primary-600" />}
                    </button>
                )
            })}
        </div>

        <button
          onClick={handleStart}
          disabled={selectedTypes.length === 0}
          className="w-full py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-slate-300 text-white rounded-xl font-bold text-lg shadow-lg shadow-primary-500/30 flex items-center justify-center transition-transform active:scale-95"
        >
          <Play className="w-5 h-5 mr-2 fill-current" />
          开始训练
        </button>
      </div>

      <button onClick={onOpenWrongBook} className="w-full bg-white p-4 rounded-xl shadow-md border border-slate-100 flex items-center justify-between group hover:shadow-lg transition-all">
        <div className="flex items-center text-slate-700 font-semibold">
          <BookOpen className="w-5 h-5 mr-3 text-rose-500" />
          错题本 & 速算笔记
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
      </button>
    </div>
  );
};

// 2. Quiz Session
const QuizSession: React.FC<{ config: SessionConfig, onFinish: (records: AnswerRecord[]) => void, onExit: () => void }> = ({ config, onFinish, onExit }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Store user selection index. null means not answered yet.
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  
  // Store accumulated time per question in ms
  const [timeSpent, setTimeSpent] = useState<number[]>([]);
  
  // Timestamp when the current question was displayed
  const [enterTime, setEnterTime] = useState<number>(Date.now());

  // Global Session Timer
  const [totalSeconds, setTotalSeconds] = useState(0);

  // Timer for display
  useEffect(() => {
    const timer = setInterval(() => setTotalSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Initialize
  useEffect(() => {
    const limit = typeof config.batchSize === 'number' ? config.batchSize : (config.customSize || 10);
    const newQuestions = Array.from({ length: limit }).map(() => {
      const randomType = config.selectedTypes[Math.floor(Math.random() * config.selectedTypes.length)];
      return generateQuestion(randomType);
    });
    setQuestions(newQuestions);
    setUserAnswers(new Array(newQuestions.length).fill(null));
    setTimeSpent(new Array(newQuestions.length).fill(0));
    setEnterTime(Date.now());
  }, [config]);

  // Handle switching questions (Prev/Next/Jump)
  const switchQuestion = (newIndex: number) => {
    if (newIndex < 0 || newIndex >= questions.length) return;
    
    // Accumulate time for current question before switching
    const now = Date.now();
    const duration = now - enterTime;
    
    setTimeSpent(prev => {
        const next = [...prev];
        next[currentIndex] = (next[currentIndex] || 0) + duration;
        return next;
    });

    setCurrentIndex(newIndex);
    setEnterTime(Date.now());
  };

  const handleSelectOption = (optionIndex: number) => {
    setUserAnswers(prev => {
        const next = [...prev];
        next[currentIndex] = optionIndex;
        return next;
    });
  };

  const handleSubmit = () => {
    // Final accumulation for the last question
    const now = Date.now();
    const duration = now - enterTime;
    const finalTimeSpent = [...timeSpent];
    finalTimeSpent[currentIndex] = (finalTimeSpent[currentIndex] || 0) + duration;

    // Build records
    const records: AnswerRecord[] = questions.map((q, idx) => ({
        questionId: q.id,
        question: q,
        selectedOptionIndex: userAnswers[idx] ?? -1,
        isCorrect: userAnswers[idx] === q.correctIndex,
        timeTakenMs: finalTimeSpent[idx],
        timestamp: now
    }));

    onFinish(records);
  };

  if (questions.length === 0) return <div className="flex justify-center items-center h-screen text-slate-400">正在生成题目...</div>;

  const currentQ = questions[currentIndex];
  const answeredCount = userAnswers.filter(a => a !== null).length;
  const isAllAnswered = answeredCount === questions.length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Top Bar */}
      <div className="bg-white px-4 py-3 shadow-sm flex justify-between items-center sticky top-0 z-10">
        <button onClick={onExit} className="p-2 hover:bg-slate-100 rounded-full text-slate-500">
           <XCircle className="w-6 h-6" />
        </button>
        <div className="flex flex-col items-center flex-1 mx-2">
             <span className="text-xs font-bold text-slate-400 tracking-wider">第 {currentIndex + 1} / {questions.length} 题</span>
        </div>
        <div className="flex items-center text-slate-700 font-mono font-medium bg-slate-100 px-3 py-1 rounded-lg text-sm">
          <Clock className="w-4 h-4 mr-2 text-slate-400" />
          {Math.floor(totalSeconds / 60)}:{(totalSeconds % 60).toString().padStart(2, '0')}
        </div>
      </div>

      {/* Question Area */}
      <div className="flex-1 flex flex-col justify-start pt-6 p-4 max-w-2xl mx-auto w-full">
        <div className="mb-6 animate-fade-in-up">
            <span className="inline-block px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-xs font-bold mb-4">
                {currentQ.type}
            </span>
            <h2 className="text-2xl md:text-3xl font-medium text-slate-800 leading-snug math-font">
                {currentQ.prompt}
            </h2>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 gap-3 mb-8">
          {currentQ.options.map((opt, idx) => {
            const isSelected = userAnswers[currentIndex] === idx;
            return (
                <button
                key={idx}
                onClick={() => handleSelectOption(idx)}
                className={`h-16 w-full rounded-xl border-2 flex items-center px-6 text-lg font-semibold math-font transition-all active:scale-[0.98] ${
                    isSelected 
                    ? 'border-primary-500 bg-primary-50 text-primary-700 shadow-md' 
                    : 'border-white bg-white text-slate-700 hover:border-slate-200 shadow-sm'
                }`}
                >
                <div className={`w-6 h-6 rounded-full border-2 mr-4 flex items-center justify-center ${isSelected ? 'border-primary-500 bg-primary-500' : 'border-slate-200'}`}>
                    {isSelected && <Check className="w-3 h-3 text-white" />}
                </div>
                {opt}
                </button>
            )
          })}
        </div>
      </div>

      {/* Navigation Footer */}
      <div className="bg-white p-4 border-t border-slate-200">
          {/* Progress Dots / Question Map */}
          <div className="flex justify-center gap-1.5 mb-4 flex-wrap max-w-md mx-auto">
              {questions.map((_, idx) => (
                  <button 
                    key={idx}
                    onClick={() => switchQuestion(idx)}
                    className={`w-2.5 h-2.5 rounded-full transition-all ${
                        idx === currentIndex ? 'bg-primary-600 scale-125' : 
                        userAnswers[idx] !== null ? 'bg-primary-300' : 'bg-slate-200'
                    }`} 
                  />
              ))}
          </div>

          <div className="flex justify-between max-w-2xl mx-auto gap-4">
              <button 
                onClick={() => switchQuestion(currentIndex - 1)}
                disabled={currentIndex === 0}
                className="flex-1 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-5 h-5 mr-1" /> 上一题
              </button>
              
              {currentIndex === questions.length - 1 ? (
                 <button 
                    onClick={handleSubmit}
                    className={`flex-1 py-3 rounded-xl font-bold text-white shadow-lg flex items-center justify-center transition-all ${
                        isAllAnswered ? 'bg-primary-600 hover:bg-primary-700 hover:shadow-primary-500/30' : 'bg-slate-400'
                    }`}
                 >
                    <Send className="w-4 h-4 mr-2" /> 提交 ({answeredCount}/{questions.length})
                 </button>
              ) : (
                <button 
                    onClick={() => switchQuestion(currentIndex + 1)}
                    className="flex-1 py-3 rounded-xl font-bold text-white bg-primary-600 hover:bg-primary-700 shadow-lg shadow-primary-500/20 flex items-center justify-center transition-transform active:scale-95"
                >
                    下一题 <ChevronRight className="w-5 h-5 ml-1" />
                </button>
              )}
          </div>
      </div>
    </div>
  );
};

// 3. Results Screen
const ResultsScreen: React.FC<{ records: AnswerRecord[], onHome: () => void, onRetry: () => void }> = ({ records, onHome, onRetry }) => {
  const correctCount = records.filter(r => r.isCorrect).length;
  const totalTime = records.reduce((acc, r) => acc + r.timeTakenMs, 0);
  const avgTime = Math.round((totalTime / records.length) / 1000);
  
  const [analysisMap, setAnalysisMap] = useState<Record<string, string>>({});

  // Generate analysis immediately and save wrong questions
  useEffect(() => {
    const wrong = records.filter(r => !r.isCorrect);
    
    // Generate Analysis for all items (local algo is fast)
    const newAnalysisMap: Record<string, string> = {};
    records.forEach(r => {
        newAnalysisMap[r.questionId] = generateAnalysis(r.question);
    });
    setAnalysisMap(newAnalysisMap);

    // Save to Wrong Book with Analysis
    if (wrong.length > 0) {
        const wrongItemsToSave = wrong.map(r => ({
            ...r,
            userNotes: '',
            analysis: newAnalysisMap[r.questionId]
        }));

        const existing = JSON.parse(localStorage.getItem('wrongBook') || '[]');
        const existingIds = new Set(existing.map((e: WrongQuestion) => e.questionId));
        const newUnique = wrongItemsToSave.filter(w => !existingIds.has(w.questionId));
        const updated = [...existing, ...newUnique];
        localStorage.setItem('wrongBook', JSON.stringify(updated));
    }
  }, [records]);

  const pieData = [
    { name: '正确', value: correctCount },
    { name: '错误', value: records.length - correctCount },
  ];

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header Stats */}
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-sm mb-8 flex flex-col md:flex-row items-center justify-between">
           <div className="flex items-center mb-6 md:mb-0 w-full md:w-auto justify-center md:justify-start">
              <div className="w-28 h-28 relative">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={5} dataKey="value">
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#ef4444'} />
                        ))}
                      </Pie>
                    </PieChart>
                 </ResponsiveContainer>
                 <div className="absolute inset-0 flex items-center justify-center flex-col">
                    <span className="text-xl font-bold text-slate-800">{Math.round((correctCount/records.length)*100)}%</span>
                    <span className="text-[10px] text-slate-400 uppercase">正确率</span>
                 </div>
              </div>
              <div className="ml-6 text-center md:text-left">
                 <h2 className="text-2xl font-bold text-slate-800">训练完成!</h2>
                 <p className="text-slate-500 mt-1 text-sm">坚持就是胜利，来看看表现吧。</p>
              </div>
           </div>
           
           <div className="flex gap-3 text-center w-full md:w-auto justify-center">
              <div className="bg-slate-50 p-3 rounded-xl min-w-[90px]">
                 <div className="text-xl font-bold text-slate-800">{avgTime}s</div>
                 <div className="text-[10px] text-slate-500 font-medium uppercase mt-1">题均用时</div>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl min-w-[90px]">
                 <div className="text-xl font-bold text-slate-800">{records.length}</div>
                 <div className="text-[10px] text-slate-500 font-medium uppercase mt-1">题目数量</div>
              </div>
           </div>
        </div>

        {/* List */}
        <div className="space-y-6 mb-24">
           {records.map((r, i) => (
             <div key={i} className={`bg-white rounded-2xl p-5 shadow-sm border-l-4 ${r.isCorrect ? 'border-emerald-400' : 'border-rose-400'}`}>
                <div className="flex justify-between items-start mb-3">
                   <div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{r.question.type}</span>
                      <p className="text-md font-medium text-slate-800 mt-1 math-font leading-relaxed">{r.question.prompt}</p>
                   </div>
                   <div className="flex flex-col items-end">
                      {r.isCorrect ? <CheckCircle className="text-emerald-500 w-5 h-5" /> : <XCircle className="text-rose-500 w-5 h-5" />}
                      <span className="text-xs text-slate-300 mt-1">{(r.timeTakenMs / 1000).toFixed(1)}s</span>
                   </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                   <div className={`p-2 rounded-lg ${r.isCorrect ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-rose-50 text-rose-800 border border-rose-100'}`}>
                      <span className="block text-xs opacity-70 mb-1">你的答案</span>
                      <span className="font-bold math-font">{r.selectedOptionIndex >= 0 ? r.question.options[r.selectedOptionIndex] : '未作答'}</span>
                   </div>
                   <div className="p-2 rounded-lg bg-slate-50 text-slate-800 border border-slate-100">
                      <span className="block text-xs opacity-70 mb-1">正确答案</span>
                      <span className="font-bold math-font">{r.question.options[r.question.correctIndex]}</span>
                   </div>
                </div>

                {/* Algorithmic Analysis Section */}
                {analysisMap[r.questionId] && (
                    <div className="mt-4 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100 text-sm text-slate-700 animate-fade-in">
                         <div className="flex items-center text-indigo-600 font-bold mb-2 text-xs uppercase tracking-wide">
                            <Zap className="w-3 h-3 mr-1 fill-current" />
                            速算技巧解析
                         </div>
                         <div className="whitespace-pre-wrap leading-relaxed font-sans text-slate-600">
                             {analysisMap[r.questionId]}
                         </div>
                    </div>
                )}
             </div>
           ))}
        </div>

        {/* Footer Actions */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t border-slate-200 flex justify-center gap-3 z-20">
           <button onClick={onHome} className="flex-1 max-w-[160px] py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors">
              返回主页
           </button>
           <button onClick={onRetry} className="flex-1 max-w-[200px] py-3 rounded-xl font-bold bg-slate-800 text-white hover:bg-slate-700 shadow-lg transition-transform active:scale-95">
              再来一组
           </button>
        </div>
      </div>
    </div>
  );
};

// 4. Wrong Book
const WrongBook: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [wrongItems, setWrongItems] = useState<WrongQuestion[]>([]);

    useEffect(() => {
        const stored = JSON.parse(localStorage.getItem('wrongBook') || '[]');
        setWrongItems(stored.reverse()); // Newest first
    }, []);

    const clearBook = () => {
        if(confirm("确定要清空所有错题记录吗？")) {
            localStorage.removeItem('wrongBook');
            setWrongItems([]);
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-10">
            <div className="bg-white shadow-sm sticky top-0 z-10 px-4 py-3 flex items-center justify-between">
                <button onClick={onBack} className="flex items-center text-slate-600 font-medium hover:text-slate-900">
                    <ArrowLeft className="w-5 h-5 mr-1" />
                    返回
                </button>
                <h1 className="text-lg font-bold text-slate-800">错题本 ({wrongItems.length})</h1>
                <button onClick={clearBook} className="text-xs text-rose-500 font-bold uppercase tracking-wider hover:text-rose-700 px-2 py-1">清空</button>
            </div>

            <div className="max-w-2xl mx-auto p-4 space-y-4">
                {wrongItems.length === 0 && (
                    <div className="text-center py-20 text-slate-400">
                        <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-20" />
                        <p>还没有错题，继续保持！</p>
                    </div>
                )}
                
                {wrongItems.map((item, idx) => (
                    <div key={idx} className="bg-white rounded-xl p-5 shadow-sm border-l-4 border-rose-400">
                        <div className="mb-3">
                             <div className="flex justify-between">
                                <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">{item.question.type}</span>
                                <span className="text-xs text-slate-300">{new Date(item.timestamp).toLocaleDateString()}</span>
                             </div>
                             <p className="text-lg font-medium text-slate-800 math-font mt-2">{item.question.prompt}</p>
                        </div>
                        <div className="flex gap-4 text-sm mb-4 bg-slate-50 p-3 rounded-lg">
                            <div className="text-rose-600">
                                <span className="font-bold block text-xs uppercase text-rose-300 mb-1">你的答案</span>
                                <span className="font-mono">{item.selectedOptionIndex >= 0 ? item.question.options[item.selectedOptionIndex] : '未作答'}</span>
                            </div>
                            <div className="w-px bg-slate-200"></div>
                            <div className="text-emerald-600">
                                <span className="font-bold block text-xs uppercase text-emerald-300 mb-1">正确答案</span>
                                <span className="font-mono">{item.question.options[item.question.correctIndex]}</span>
                            </div>
                        </div>
                        {item.analysis && (
                            <div className="bg-indigo-50 p-3 rounded-lg text-sm text-slate-700 border border-indigo-100">
                                <span className="font-bold text-indigo-500 block text-xs uppercase mb-1 flex items-center">
                                    <Zap className="w-3 h-3 mr-1" /> 速算技巧
                                </span>
                                <div className="whitespace-pre-wrap">{item.analysis}</div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

// --- Main App Logic ---

enum View {
  HOME,
  QUIZ,
  RESULTS,
  WRONG_BOOK
}

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.HOME);
  const [config, setConfig] = useState<SessionConfig>({ batchSize: 10, selectedTypes: [] });
  const [lastRecords, setLastRecords] = useState<AnswerRecord[]>([]);

  const startSession = (cfg: SessionConfig) => {
    setConfig(cfg);
    setView(View.QUIZ);
  };

  const finishSession = (records: AnswerRecord[]) => {
    setLastRecords(records);
    setView(View.RESULTS);
  };

  return (
    <div className="antialiased font-sans text-slate-900 bg-slate-50 min-h-screen selection:bg-primary-100">
      {view === View.HOME && (
        <HomeScreen 
            onStart={startSession} 
            onOpenWrongBook={() => setView(View.WRONG_BOOK)} 
        />
      )}
      
      {view === View.QUIZ && (
        <QuizSession 
            config={config} 
            onFinish={finishSession} 
            onExit={() => setView(View.HOME)} 
        />
      )}
      
      {view === View.RESULTS && (
        <ResultsScreen 
            records={lastRecords} 
            onHome={() => setView(View.HOME)} 
            onRetry={() => startSession(config)} 
        />
      )}

      {view === View.WRONG_BOOK && (
          <WrongBook onBack={() => setView(View.HOME)} />
      )}
    </div>
  );
};

export default App;
