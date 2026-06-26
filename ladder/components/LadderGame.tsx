'use client';

import React, { useState } from 'react';

// ── Constants ──────────────────────────────────────────────────────────────
const NUM_ROWS  = 13;
const COL_SPC   = 80;   // px between columns
const ROW_H     = 30;   // px per row
const SVG_PX    = 50;   // horizontal padding in SVG
const SVG_PY    = 6;    // vertical padding in SVG

const ANIM_MS   = 2200; // path animation duration (ms)

const COLORS = [
  '#FF6B9D', '#7C3AED', '#0EA5E9', '#F59E0B',
  '#10B981', '#EF4444', '#8B5CF6', '#F97316',
];

const BG_COLORS = [
  '#FFF0F7', '#F5F0FF', '#EFF8FF', '#FFFBEB',
  '#ECFDF5', '#FEF2F2', '#F5F3FF', '#FFF7ED',
];

const PRIZE_PLACEHOLDERS = [
  '🍕 피자', '🎂 케이크', '☕ 커피', '🎁 선물',
  '👑 왕관', '💀 꽝', '🌟 스타', '🎯 당첨',
];

// ── Ladder logic ───────────────────────────────────────────────────────────
function makeBars(n: number): boolean[][] {
  return Array.from({ length: NUM_ROWS }, () => {
    const row = new Array(n - 1).fill(false);
    for (let c = 0; c < n - 1; c++) {
      if (!row[c - 1] && Math.random() < 0.42) row[c] = true;
    }
    return row;
  });
}

function calcResults(n: number, bars: boolean[][]): number[] {
  return Array.from({ length: n }, (_, p) => {
    let c = p;
    for (const row of bars) {
      if (row[c]) c++;
      else if (c > 0 && row[c - 1]) c--;
    }
    return c;
  });
}

function makePathD(
  p: number,
  bars: boolean[][],
  cx: (c: number) => number,
  ry: (r: number) => number,
): string {
  let c = p;
  const pts: string[] = [`${cx(c)},${ry(0)}`];
  for (let r = 0; r < bars.length; r++) {
    const y = ry(r + 0.5);
    if (bars[r][c]) {
      pts.push(`${cx(c)},${y}`, `${cx(c + 1)},${y}`);
      c++;
    } else if (c > 0 && bars[r][c - 1]) {
      pts.push(`${cx(c)},${y}`, `${cx(c - 1)},${y}`);
      c--;
    }
  }
  pts.push(`${cx(c)},${ry(bars.length)}`);
  return `M ${pts.join(' L ')}`;
}

// ── Component ──────────────────────────────────────────────────────────────
export default function LadderGame() {
  const [phase, setPhase]           = useState<'setup' | 'game'>('setup');
  const [count, setCount]           = useState(4);
  const [playerNames, setPlayerNames] = useState<string[]>(Array(8).fill(''));
  const [prizeNames,  setPrizeNames]  = useState<string[]>(Array(8).fill(''));

  // game state
  const [bars,     setBars]     = useState<boolean[][]>([]);
  const [results,  setResults]  = useState<number[]>([]);
  const [animKeys, setAnimKeys] = useState<number[]>(Array(8).fill(0));
  const [revealed, setRevealed] = useState<Set<number>>(new Set());

  // SVG helpers
  const cx = (c: number) => SVG_PX + c * COL_SPC;
  const ry = (r: number) => SVG_PY + r * ROW_H;
  const svgW = SVG_PX * 2 + (count - 1) * COL_SPC;
  const svgH = SVG_PY * 2 + NUM_ROWS * ROW_H;

  // prize column → player index that reached it (after reveal)
  const prizeRevealedBy = new Map<number, number>();
  results.forEach((prizeIdx, playerIdx) => {
    if (revealed.has(playerIdx)) prizeRevealedBy.set(prizeIdx, playerIdx);
  });

  const allRevealed = revealed.size >= count;

  // Offset for label rows so columns align with SVG verticals
  const labelML = SVG_PX - COL_SPC / 2;

  // ── Handlers ──────────────────────────────────────────────
  const startGame = () => {
    const newBars = makeBars(count);
    setBars(newBars);
    setResults(calcResults(count, newBars));
    setAnimKeys(Array(8).fill(0));
    setRevealed(new Set());
    setPhase('game');
  };

  const reset = () => setPhase('setup');

  const revealOne = (i: number) => {
    if (animKeys[i] > 0 || revealed.has(i)) return;
    setAnimKeys(prev => { const n = [...prev]; n[i] = (n[i] ?? 0) + 1; return n; });
  };

  const revealAll = () => {
    setAnimKeys(prev => prev.map((k, i) => (i < count && k === 0 ? 1 : k)));
  };

  const onAnimEnd = (i: number) => {
    setRevealed(prev => new Set([...prev, i]));
  };

  const setPlayer = (i: number, v: string) =>
    setPlayerNames(prev => { const n = [...prev]; n[i] = v; return n; });

  const setPrize = (i: number, v: string) =>
    setPrizeNames(prev => { const n = [...prev]; n[i] = v; return n; });

  // ── Setup ──────────────────────────────────────────────────
  if (phase === 'setup') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-100 via-purple-50 to-sky-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-xl bg-white/90 backdrop-blur rounded-3xl shadow-2xl p-6 md:p-8">

          {/* Title */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-3 animate-float inline-block">🎲</div>
            <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
              사다리타기
            </h1>
            <p className="text-gray-400 text-sm mt-1">두근두근 운명의 사다리! 🌟</p>
          </div>

          {/* Player count */}
          <div className="mb-6">
            <p className="text-sm font-bold text-gray-500 mb-2 text-center">참가 인원</p>
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setCount(c => Math.max(2, c - 1))}
                className="w-11 h-11 rounded-full bg-pink-100 hover:bg-pink-200 active:scale-95 text-pink-600 font-bold text-2xl transition-all shadow-sm"
              >
                −
              </button>
              <span className="text-3xl font-black text-gray-700 w-10 text-center tabular-nums">
                {count}
              </span>
              <button
                onClick={() => setCount(c => Math.min(8, c + 1))}
                className="w-11 h-11 rounded-full bg-pink-100 hover:bg-pink-200 active:scale-95 text-pink-600 font-bold text-2xl transition-all shadow-sm"
              >
                +
              </button>
            </div>
          </div>

          {/* Name / Prize inputs */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-7">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">참가자</p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">결과</p>
            {Array.from({ length: count }, (_, i) => (
              <React.Fragment key={i}>
                <input
                  type="text"
                  value={playerNames[i]}
                  onChange={e => setPlayer(i, e.target.value)}
                  placeholder={`참가자 ${i + 1}`}
                  maxLength={8}
                  className="px-3 py-2 rounded-xl border-2 focus:outline-none text-sm transition-colors"
                  style={{
                    borderColor: '#F3F4F6',
                    borderLeftColor: COLORS[i],
                    borderLeftWidth: 4,
                  }}
                  onFocus={e => (e.currentTarget.style.borderColor = COLORS[i])}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = '#F3F4F6';
                    e.currentTarget.style.borderLeftColor = COLORS[i];
                  }}
                />
                <input
                  type="text"
                  value={prizeNames[i]}
                  onChange={e => setPrize(i, e.target.value)}
                  placeholder={PRIZE_PLACEHOLDERS[i]}
                  maxLength={10}
                  className="px-3 py-2 rounded-xl border-2 border-gray-100 focus:border-purple-300 focus:outline-none text-sm transition-colors"
                />
              </React.Fragment>
            ))}
          </div>

          {/* Start button */}
          <button
            onClick={startGame}
            className="w-full py-4 rounded-2xl font-black text-lg text-white shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.97] transition-all"
            style={{
              background: 'linear-gradient(135deg, #FF6B9D 0%, #C77DFF 50%, #4FC3F7 100%)',
            }}
          >
            🎯 사다리 만들기!
          </button>
        </div>
      </div>
    );
  }

  // ── Game ───────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-100 via-purple-50 to-sky-100 flex flex-col items-center p-4 py-6 gap-4">

      {/* Top bar */}
      <div className="w-full max-w-3xl flex items-center justify-between">
        <button
          onClick={reset}
          className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-xl hover:bg-white/70 transition-colors"
        >
          ← 다시 설정
        </button>
        <h1 className="text-xl font-black bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent">
          🎲 사다리타기
        </h1>
        {!allRevealed ? (
          <button
            onClick={revealAll}
            className="text-sm px-4 py-1.5 rounded-xl text-white font-bold hover:opacity-90 active:scale-95 transition-all shadow-md"
            style={{ background: 'linear-gradient(135deg, #FF6B9D, #7C3AED)' }}
          >
            모두 공개 ✨
          </button>
        ) : (
          <div className="w-24" />
        )}
      </div>

      {/* Board */}
      <div className="w-full max-w-3xl bg-white/90 backdrop-blur rounded-3xl shadow-2xl p-4 md:p-6">

        {/* Status */}
        <p className="text-center text-sm text-gray-400 mb-4">
          {allRevealed
            ? '🎊 모두 공개됐어요!'
            : `${revealed.size} / ${count} 공개됨 — 이름을 클릭해 공개하세요!`}
        </p>

        {/* Scrollable ladder */}
        <div className="overflow-x-auto pb-1">
          <div style={{ minWidth: svgW }}>

            {/* Player name row */}
            <div
              className="flex mb-2"
              style={{ marginLeft: labelML }}
            >
              {Array.from({ length: count }, (_, i) => {
                const isAnimating = animKeys[i] > 0 && !revealed.has(i);
                const isDone      = revealed.has(i);
                return (
                  <div
                    key={i}
                    style={{ width: COL_SPC }}
                    className="flex flex-col items-center gap-1"
                  >
                    {/* Name badge */}
                    <div
                      className="px-2 py-1 rounded-lg text-xs font-black truncate max-w-full text-center"
                      style={{ background: BG_COLORS[i], color: COLORS[i] }}
                    >
                      {playerNames[i] || `참가자 ${i + 1}`}
                    </div>

                    {/* Reveal button / state indicator */}
                    {!isAnimating && !isDone && (
                      <button
                        onClick={() => revealOne(i)}
                        className="text-[11px] px-2.5 py-0.5 rounded-full text-white font-bold hover:opacity-85 active:scale-90 transition-all shadow-sm"
                        style={{ background: COLORS[i] }}
                      >
                        공개
                      </button>
                    )}
                    {isAnimating && (
                      <span className="text-xs animate-pulse" style={{ color: COLORS[i] }}>
                        ···
                      </span>
                    )}
                    {isDone && (
                      <span className="text-sm font-bold" style={{ color: COLORS[i] }}>✓</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* SVG Ladder */}
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              width={svgW}
              height={svgH}
              style={{ display: 'block', maxWidth: '100%' }}
            >
              {/* Vertical lines */}
              {Array.from({ length: count }, (_, i) => (
                <line
                  key={`v${i}`}
                  x1={cx(i)} y1={ry(0)}
                  x2={cx(i)} y2={ry(NUM_ROWS)}
                  stroke="#E9ECEF"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ))}

              {/* Horizontal bars */}
              {bars.map((row, r) =>
                row.map((has, c) =>
                  has ? (
                    <line
                      key={`h${r}-${c}`}
                      x1={cx(c)}     y1={ry(r + 0.5)}
                      x2={cx(c + 1)} y2={ry(r + 0.5)}
                      stroke="#CED4DA"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  ) : null,
                ),
              )}

              {/* Animated player paths */}
              {Array.from({ length: count }, (_, i) =>
                animKeys[i] > 0 ? (
                  <path
                    key={`path-${i}-${animKeys[i]}`}
                    d={makePathD(i, bars, cx, ry)}
                    pathLength={100}
                    stroke={COLORS[i]}
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="100 100"
                    style={
                      revealed.has(i)
                        ? { strokeDashoffset: 0 }
                        : {
                            animation: `draw-path ${ANIM_MS}ms linear forwards`,
                          }
                    }
                    onAnimationEnd={() => onAnimEnd(i)}
                  />
                ) : null,
              )}

              {/* End dots */}
              {Array.from({ length: count }, (_, i) => {
                if (!revealed.has(i)) return null;
                const prizeCol = results[i];
                return (
                  <circle
                    key={`dot-${i}`}
                    cx={cx(prizeCol)}
                    cy={ry(NUM_ROWS)}
                    r={7}
                    fill={COLORS[i]}
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>

            {/* Prize row */}
            <div
              className="flex mt-2"
              style={{ marginLeft: labelML }}
            >
              {Array.from({ length: count }, (_, prizeCol) => {
                const byPlayer = prizeRevealedBy.get(prizeCol);
                const isRevealed = byPlayer !== undefined;
                return (
                  <div
                    key={prizeCol}
                    style={{ width: COL_SPC }}
                    className="flex flex-col items-center"
                  >
                    {isRevealed ? (
                      <div
                        className="px-2 py-1 rounded-lg text-xs font-black text-center max-w-full animate-bounce-in"
                        style={{
                          background: BG_COLORS[byPlayer!],
                          color: COLORS[byPlayer!],
                        }}
                      >
                        {prizeNames[prizeCol] || PRIZE_PLACEHOLDERS[prizeCol]}
                      </div>
                    ) : (
                      <div className="px-3 py-1 rounded-lg text-xs font-bold text-gray-300 bg-gray-50 border border-dashed border-gray-200">
                        ?
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Results summary */}
        {allRevealed && (
          <div className="mt-6 animate-pop-in">
            <h3 className="text-center font-black text-gray-600 mb-3 text-sm uppercase tracking-wide">
              🎊 최종 결과
            </h3>
            <div className="space-y-2 mb-5">
              {Array.from({ length: count }, (_, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5 rounded-2xl"
                  style={{ background: BG_COLORS[i] }}
                >
                  <span className="font-black text-sm" style={{ color: COLORS[i] }}>
                    {playerNames[i] || `참가자 ${i + 1}`}
                  </span>
                  <span className="text-gray-300 font-light">——▶</span>
                  <span className="font-bold text-sm text-gray-700">
                    {prizeNames[results[i]] || PRIZE_PLACEHOLDERS[results[i]]}
                  </span>
                </div>
              ))}
            </div>
            <button
              onClick={reset}
              className="w-full py-3.5 rounded-2xl font-black text-white shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.97] transition-all"
              style={{
                background: 'linear-gradient(135deg, #FF6B9D 0%, #C77DFF 50%, #4FC3F7 100%)',
              }}
            >
              🔄 다시하기
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
