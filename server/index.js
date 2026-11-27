import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = process.env.PORT || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(cors());
app.use(express.json());

function calculateExpression(input) {
  let index = 0;
  const skipSpaces = () => {
    while (/\s/.test(input[index] || '') && index < input.length) index++;
  };
  const parseNumber = () => {
    skipSpaces();
    let sign = 1;
    if (input[index] === '+') { index++; sign = 1; }
    else if (input[index] === '-') { index++; sign = -1; }
    const start = index;
    while (/[0-9.]/.test(input[index] || '') && index < input.length) index++;
    if (start === index) throw new Error('Invalid number');
    const numberText = input.slice(start, index);
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(numberText) || (numberText.match(/\./g) || []).length > 1) {
      throw new Error('Invalid number');
    }
    const number = Number(numberText);
    if (!Number.isFinite(number)) throw new Error('Invalid number');
    return sign * number;
  };
  const parseFactor = () => {
    skipSpaces();
    if (input[index] === '(') {
      index++;
      const value = parseExpression();
      skipSpaces();
      if (input[index] !== ')') throw new Error('Missing closing parenthesis');
      index++;
      return value;
    }
    if (input[index] === '+' || input[index] === '-') return parseNumber();
    return parseNumber();
  };
  const parseTerm = () => {
    let value = parseFactor();
    while (true) {
      skipSpaces();
      if (input[index] === '*' || input[index] === '/' || input[index] === '%') {
        const operator = input[index++];
        const right = parseFactor();
        if (operator === '*' ) value *= right;
        if (operator === '/' ) {
          if (right === 0) throw new Error('Cannot divide by zero');
          value /= right;
        }
        if (operator === '%' ) {
          if (right === 0) throw new Error('Cannot divide by zero');
          value %= right;
        }
      } else break;
    }
    return value;
  };
  const parseExpression = () => {
    let value = parseTerm();
    while (true) {
      skipSpaces();
      if (input[index] === '+' || input[index] === '-') {
        const operator = input[index++];
        const right = parseTerm();
        value = operator === '+' ? value + right : value - right;
      } else break;
    }
    return value;
  };
  const result = parseExpression();
  skipSpaces();
  if (index !== input.length) throw new Error('Invalid trailing input');
  if (!Number.isFinite(result)) throw new Error('Result is not finite');
  return Number.parseFloat(result.toPrecision(12));
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', app: 'ABDUL Calculator API' }));
app.post('/api/calculate', (req, res) => {
  const { expression } = req.body || {};
  if (typeof expression !== 'string' || !/^[0-9+*/().%\s-]+$/.test(expression)) {
    return res.status(400).json({ error: 'Invalid mathematical expression' });
  }
  try {
    const result = calculateExpression(expression);
    res.json({ expression, result });
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Please check your calculation' });
  }
});

app.use((error, _req, res, next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'Invalid JSON request' });
  }
  next(error);
});

const distPath = path.resolve(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'), error => {
    if (error) res.status(404).json({ error: 'Build the frontend with npm run build' });
  });
});
app.listen(PORT, () => console.log(`ABDUL API running at http://localhost:${PORT}`));
