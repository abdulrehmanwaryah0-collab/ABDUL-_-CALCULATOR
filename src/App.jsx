import React, { useEffect, useMemo, useState } from 'react';
import { Mic, MicOff, Volume2, Delete, RotateCcw, Sparkles, History, Calculator as CalcIcon } from 'lucide-react';

const spokenNumbers = {
  zero: 0, oh: 0, one: 1, two: 2, to: 2, too: 2, three: 3, four: 4, for: 4,
  five: 5, six: 6, seven: 7, eight: 8, ate: 8, nine: 9, ten: 10, eleven: 11,
  twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30,
  forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};

function parseSpokenNumber(words) {
  let total = 0;
  let current = 0;
  for (const word of words) {
    if (word === 'hundred') current *= 100;
    else if (word === 'thousand') {
      total += (current || 1) * 1000;
      current = 0;
    } else if (Object.hasOwn(spokenNumbers, word)) current += spokenNumbers[word];
  }
  return total + current;
}

function wordsToExpression(text) {
  let s = text.toLowerCase()
    .replace(/[?,]/g, ' ')
    .replace(/\bmultiplied\s+by\b|\bmultiply\b|\btimes\b|\binto\b/g, ' * ')
    .replace(/\bdivided\s+by\b|\bdivide\b/g, ' / ')
    .replace(/\bplus\b|\badd\b/g, ' + ')
    .replace(/\bminus\b|\bsubtract\b/g, ' - ')
    .replace(/\bpercent\b/g, ' % ')
    .replace(/\bwhat\s+is\b|\bcalculate\b|\bcalculator\b|\bplease\b|\bcan\s+you\b|\btell\s+me\b|\banswer\b|\bthe\b|\bof\b|\bby\b|\band\b/g, ' ');

  s = s.replace(/([^0-9a-z%+*/().-])/gi, ' ');
  const tokens = s.trim().split(/\s+/).filter(Boolean);
  const result = [];
  let numberWords = [];

  const flushNumber = () => {
    if (numberWords.length) {
      result.push(String(parseSpokenNumber(numberWords)));
      numberWords = [];
    }
  };

  for (const token of tokens) {
    if (/^[0-9]+(?:\.[0-9]+)?$/.test(token)) {
      flushNumber();
      result.push(token);
    } else if (/^[+*/().%-]$/.test(token)) {
      flushNumber();
      result.push(token);
    } else if (Object.hasOwn(spokenNumbers, token) || token === 'hundred' || token === 'thousand') {
      numberWords.push(token);
    }
  }
  flushNumber();
  return result.join('');
}
function say(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US'; utterance.rate = 0.94; utterance.pitch = 1.08;
  window.speechSynthesis.speak(utterance);
}
export default function App() {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [answer, setAnswer] = useState('');
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('Ready when you are. Try saying “multiply 60 by 3”.');
  const [history, setHistory] = useState([]);
  const [active, setActive] = useState('');
  const [voiceSupported] = useState(() => typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition));
  const buttons = [['AC','clear'],['⌫','delete'],['%','operator'],['÷','operator'],['7','number'],['8','number'],['9','number'],['×','operator'],['4','number'],['5','number'],['6','number'],['−','operator'],['1','number'],['2','number'],['3','number'],['+','operator'],['±','sign'],['0','number'],['.','number'],['=','equal']];
  const pretty = value => value.replace(/\*/g,' × ').replace(/\//g,' ÷ ').replace(/-/g,' − ');
  const calculate = async (expr) => {
    if (!expr.trim()) return;
    try {
      const response = await fetch('/api/calculate', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({expression:expr}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Calculation failed');
      const result = String(data.result);
      setDisplay(result); setAnswer(result); setExpression(expr); setHistory(h => [{expr, result}, ...h].slice(0,8));
      setMessage(`Your answer is ${result}.`);
      say(`Your answer is ${result}`);
    } catch (e) { setMessage(e.message); say('Sorry, please check that calculation.'); }
  };
  const press = (label) => {
    setActive(label); setTimeout(() => setActive(''), 160);
    if (label === 'AC') { setDisplay('0'); setExpression(''); setAnswer(''); setMessage('Cleared.'); return; }
    if (label === '⌫') {
      setDisplay(v => v.length > 1 ? v.slice(0,-1) : '0');
      setExpression('');
      setAnswer('');
      return;
    }
    if (label === '=') { calculate(display); return; }
    if (label === '±') {
      setDisplay(v => v === '0' ? v : v.startsWith('-') ? v.slice(1) : '-' + v);
      setAnswer('');
      return;
    }
    const val = label === '×' ? '*' : label === '÷' ? '/' : label === '−' ? '-' : label;
    setDisplay(v => {
      if (answer) {
        return /^[0-9.]$/.test(val) ? (val === '.' ? answer + '.' : val) : answer + val;
      }
      if (/^[0-9]$/.test(val)) {
        if (v === '0') return val;
        return v + val;
      }
      if (val === '.') {
        const currentNumber = v.split(/[+\-*/%]/).pop();
        return currentNumber.includes('.') ? v : v + '.';
      }
      if (/[+*/%-]/.test(val)) {
        if (!v || v === '-') return v;
        return /[+*/%\-]$/.test(v) ? v.slice(0, -1) + val : v + val;
      }
      return v;
    });
    setAnswer('');
    setExpression('');
  };
  const startVoice = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setMessage('Voice recognition is not supported in this browser. Try Chrome or Edge.'); return; }
    const recognition = new Recognition();
    recognition.lang = 'en-US'; recognition.interimResults = false; recognition.maxAlternatives = 1;
    recognition.onstart = () => { setListening(true); setMessage('Listening… speak your calculation now.'); };
    recognition.onerror = e => { setListening(false); setMessage(`Voice error: ${e.error}. Please try again.`); };
    recognition.onend = () => setListening(false);
    recognition.onresult = e => {
      const words = e.results[0][0].transcript;
      const expr = wordsToExpression(words);
      setMessage(`I heard: “${words}”`);
      if (expr && /[0-9]/.test(expr)) { setDisplay(expr); calculate(expr); }
      else { setMessage(`I heard “${words}”, but couldn't understand the maths. Try “60 times 3”.`); say('I could not understand that calculation.'); }
    };
    recognition.start();
  };
  useEffect(() => { const fn = e => { if (/^[0-9.+\-*/%]$/.test(e.key)) press(e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key === '-' ? '−' : e.key); else if (e.key === 'Enter') press('='); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Escape') press('AC'); }; window.addEventListener('keydown',fn); return () => window.removeEventListener('keydown',fn); });
  return <main className="scene">
    <div className="orb orb-one"/><div className="orb orb-two"/><div className="grid-glow"/>
    <header className="topbar"><div className="brand"><div className="brand-icon"><CalcIcon size={20}/></div><div><b>ABDUL</b><span>INTELLIGENT CALCULATOR</span></div></div><div className="status"><i/> SYSTEM ONLINE</div></header>
    <section className="layout">
      <div className="intro"><div className="eyebrow"><Sparkles size={14}/> NEXT-GEN COMPUTING</div><h1>Math, with a<br/><em>voice of its own.</em></h1><p>A premium 3D calculator that listens, calculates, and speaks your answer out loud.</p><div className="feature-list"><span><i/> Voice powered</span><span><i/> Instant calculations</span><span><i/> 3D interactive design</span></div></div>
      <div className="calculator-wrap"><div className="calculator">
        <div className="calc-top"><div className="mini-brand"><span className="mini-dot"/> ABDUL <small>PRO</small></div><div className="live">● LIVE</div></div>
        <div className="screen"><div className="screen-label">YOUR CALCULATION</div><div className="expression">{pretty(expression || display)}</div><div className="result">{answer ? `= ${answer}` : 'Ready'}</div><div className="screen-line"/></div>
        <div className="voice-row"><button className={`voice-button ${listening?'listening':''}`} onClick={startVoice}><Mic size={18}/><span>{listening?'LISTENING…':'TALK TO ABDUL'}</span><span className="voice-pulse"/></button><button className="speak-button" title="Speak last answer" onClick={()=>answer?say(`Your answer is ${answer}`):say('No answer yet')}><Volume2 size={19}/></button></div>
        <div className="keypad">{buttons.map(([label,type],i)=><button key={i} onClick={()=>press(label)} className={`key ${type} ${active===label?'pressed':''} ${label==='='?'equals':''}`}>{label}</button>)}</div>
        <div className="calc-footer"><span>DESIGNED BY ABDUL</span><span>PRECISION ENGINE v1.0</span></div>
      </div></div>
      <aside className="side-panel"><div className="panel-title"><span><History size={16}/> ACTIVITY</span><button onClick={()=>setHistory([])}>CLEAR</button></div>{history.length ? history.map((h,i)=><div className="history-item" key={i}><span>{pretty(h.expr)}</span><b>{h.result}</b></div>) : <div className="empty-history">Your calculations will appear here.</div>}<div className="assistant-card"><div className="assistant-icon"><Sparkles size={18}/></div><b>ABDUL AI ASSISTANT</b><p>{message}</p><small>{voiceSupported?'VOICE INPUT AVAILABLE':'VOICE INPUT NEEDS CHROME / EDGE'}</small></div></aside>
    </section>
    <footer className="page-footer">© 2026 ABDUL CALCULATOR <span>BUILT FOR THE BOLD.</span></footer>
  </main>;
}
