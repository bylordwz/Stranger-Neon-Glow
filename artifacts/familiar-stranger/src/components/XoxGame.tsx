import React, { useMemo } from "react";
import { X, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";

interface XoxState {
  b: string;          // 9 chars: '_','X','O'
  x: string;          // stranger who plays X
  o: string | null;   // stranger who plays O (null = waiting)
  t: "X" | "O";      // current turn
  w: "X" | "O" | "D" | null; // winner (D=draw)
}

export function parseXox(content: string): XoxState | null {
  if (!content.startsWith("__XOX__:")) return null;
  try { return JSON.parse(content.slice(8)); } catch { return null; }
}

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function checkWinner(b: string): "X" | "O" | "D" | null {
  for (const [a, c, d] of LINES)
    if (b[a] !== "_" && b[a] === b[c] && b[c] === b[d]) return b[a] as "X" | "O";
  return b.includes("_") ? null : "D";
}

function winLine(b: string): number[] | null {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] !== "_" && b[a] === b[c] && b[c] === b[d]) return line;
  }
  return null;
}

interface Msg { id: string; strangerId: string; content: string; }

interface Props {
  messages: Msg[];
  myStrangerId: string;
  onSendMessage: (content: string) => void;
  onClose: () => void;
  language: string;
}

export default function XoxGame({ messages, myStrangerId, onSendMessage, onClose, language }: Props) {
  const game = useMemo(() => {
    const xoxMsgs = messages.filter(m => m.content.startsWith("__XOX__:"));
    const last = xoxMsgs[xoxMsgs.length - 1];
    return last ? parseXox(last.content) : null;
  }, [messages]);

  const myMarker = game?.x === myStrangerId ? "X" : game?.o === myStrangerId ? "O" : null;
  const isMyTurn = !!(myMarker && game && game.t === myMarker && !game.w);
  const wLine = game ? winLine(game.b) : null;
  const tr = language === "tr";

  const send = (state: XoxState) => onSendMessage(`__XOX__:${JSON.stringify(state)}`);

  const startGame = () => send({ b: "_________", x: myStrangerId, o: null, t: "X", w: null });
  const joinGame = () => { if (game && game.o === null) send({ ...game, o: myStrangerId }); };
  const newGame = () => {
    if (!game) return;
    const [nx, no] = game.o === myStrangerId ? [myStrangerId, game.x] : [game.x, game.o!];
    send({ b: "_________", x: nx, o: no, t: "X", w: null });
  };
  const makeMove = (pos: number) => {
    if (!isMyTurn || !game || game.b[pos] !== "_") return;
    const arr = game.b.split("");
    arr[pos] = myMarker!;
    const nb = arr.join("");
    const w = checkWinner(nb);
    send({ b: nb, x: game.x, o: game.o!, t: w ? game.t : (myMarker === "X" ? "O" : "X"), w: w ?? null });
  };

  const iWon = game?.w && game.w !== "D" && ((game.w === "X" && game.x === myStrangerId) || (game.w === "O" && game.o === myStrangerId));
  const statusText = !game ? "" : game.w ? (game.w === "D" ? (tr ? "Berabere! 🤝" : "Draw! 🤝") : iWon ? (tr ? "Kazandın! 🎉" : "You won! 🎉") : (tr ? "Kaybettin 😔" : "You lost 😔")) : !myMarker ? (tr ? "İzliyorsunuz" : "Spectating") : isMyTurn ? (tr ? "Senin sıran ✨" : "Your turn ✨") : (tr ? "Karşı tarafın sırası…" : "Opponent's turn…");

  const cellStyle = (cell: string, idx: number) => {
    if (cell === "_") return {};
    const win = wLine?.includes(idx);
    return cell === "X"
      ? { color: win ? "#ff6b35" : "rgba(255,107,53,0.85)", textShadow: win ? "0 0 16px #ff6b35" : undefined }
      : { color: win ? "#00d4ff" : "rgba(0,212,255,0.85)", textShadow: win ? "0 0 16px #00d4ff" : undefined };
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 flex flex-col"
      style={{ background: "rgba(4,4,6,0.97)", backdropFilter: "blur(18px)" }}
    >
      {/* Header */}
      <div className="flex-none flex items-center justify-between px-4 py-3 border-b border-white/10">
        <span className="font-bold text-base" style={{ color: "#a855f7" }}>🎮 {tr ? "XOX Oyunu" : "Tic-Tac-Toe"}</span>
        <button onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-6">

        {/* Player badge */}
        {game && game.o !== null && myMarker && (
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="px-4 py-1.5 rounded-full text-sm font-bold"
            style={myMarker === "X"
              ? { background: "rgba(255,107,53,0.15)", border: "1px solid rgba(255,107,53,0.4)", color: "#ff6b35" }
              : { background: "rgba(0,212,255,0.15)", border: "1px solid rgba(0,212,255,0.4)", color: "#00d4ff" }
            }
          >
            {myMarker === "X" ? "✕" : "○"} {myMarker === "X" ? (tr ? "Sen X'sin" : "You are X") : (tr ? "Sen O'sun" : "You are O")}
          </motion.div>
        )}

        {/* No game state */}
        {!game && (
          <div className="text-center">
            <p className="text-6xl mb-5">🎮</p>
            <motion.button whileTap={{ scale: 0.95 }} onClick={startGame}
              className="px-8 py-3 rounded-2xl text-sm font-bold"
              style={{ background: "rgba(168,85,247,0.2)", border: "1px solid rgba(168,85,247,0.5)", color: "#a855f7", boxShadow: "0 0 20px rgba(168,85,247,0.2)" }}
            >
              {tr ? "Oyun Başlat" : "Start Game"}
            </motion.button>
          </div>
        )}

        {/* Waiting for partner to join */}
        {game && game.o === null && game.x === myStrangerId && (
          <div className="text-center">
            <div className="flex justify-center space-x-2 mb-4">
              {[0,1,2].map(i => (
                <motion.div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: "#a855f7" }}
                  animate={{ y: [0, -8, 0] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.18 }} />
              ))}
            </div>
            <p className="text-sm text-muted-foreground">{tr ? "Karşı taraf bekleniyor…" : "Waiting for opponent to join…"}</p>
          </div>
        )}

        {/* Join game */}
        {game && game.o === null && game.x !== myStrangerId && (
          <div className="text-center">
            <p className="text-4xl mb-4">🎯</p>
            <motion.button whileTap={{ scale: 0.95 }} onClick={joinGame}
              className="px-8 py-3 rounded-2xl text-sm font-bold"
              style={{ background: "rgba(168,85,247,0.2)", border: "1px solid rgba(168,85,247,0.5)", color: "#a855f7" }}
            >
              {tr ? "Oyuna Katıl!" : "Join the game!"}
            </motion.button>
          </div>
        )}

        {/* Board */}
        {game && game.o !== null && (
          <div className="grid grid-cols-3 gap-2.5">
            {game.b.split("").map((cell, idx) => {
              const isWin = wLine?.includes(idx);
              const canClick = isMyTurn && cell === "_" && !game.w;
              return (
                <motion.button key={idx} onClick={() => makeMove(idx)}
                  whileTap={canClick ? { scale: 0.88 } : undefined}
                  className="w-[88px] h-[88px] rounded-2xl flex items-center justify-center text-4xl font-black transition-all duration-150"
                  style={{
                    background: isWin ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.04)",
                    border: isWin ? "1.5px solid rgba(255,255,255,0.2)" : "1px solid rgba(255,255,255,0.07)",
                    cursor: canClick ? "pointer" : "default",
                    boxShadow: isWin ? "0 0 24px rgba(255,255,255,0.08), inset 0 0 16px rgba(255,255,255,0.04)" : undefined,
                  }}
                >
                  <span style={cellStyle(cell, idx)}>
                    {cell === "X" ? "✕" : cell === "O" ? "○" : ""}
                  </span>
                  {cell === "_" && canClick && (
                    <span className="text-white/8 text-xl select-none">+</span>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Status */}
        {game && game.o !== null && (
          <motion.p key={statusText} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            className="text-base font-semibold text-center"
            style={{ color: game.w ? (game.w === "D" ? "#fbbf24" : iWon ? "#22c55e" : "#ef4444") : "#c4c4c4" }}
          >
            {statusText}
          </motion.p>
        )}

        {/* New game */}
        {game && game.w && (
          <motion.button whileTap={{ scale: 0.95 }} onClick={newGame}
            className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold"
            style={{ background: "rgba(168,85,247,0.15)", border: "1px solid rgba(168,85,247,0.35)", color: "#a855f7" }}
          >
            <RotateCcw className="w-4 h-4" /> {tr ? "Yeni Oyun" : "New Game"}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
