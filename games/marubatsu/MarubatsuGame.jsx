import { useState }  from 'react';
import "./MarubatsuGame.css";

const WINING_LIMES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

function findWinningLine(board) {
    return WINING_LIMES.find(([a, b, c]) => 
        board[a] !== "" && board[a] === board[b] && board[a] === board[c]
    );
}

export default function MarubatsuGame() {
    const [board, setBoard] = useState(() => Array(9).fill(""));
    const moveCount = board.filter(mark => mark !== "").length;
    const turn = moveCount % 2 === 0 ? "〇" : "×";
    const winningLine = findWinningLine(board);
    const isDraw = !winningLine && moveCount === board.length;
    const isFinished = Boolean(winningLine) || isDraw;

    function play(index) {
        if (isFinished || board[index] !== "") return;

        const nextBoard = [...board];
        nextBoard[index] = turn;
        setBoard(nextBoard);
    }

    function reset() {
        setBoard(Array(9).fill(""));
    }

    return (
        <main className="marubatsu-game">
            <h1>〇×ゲーム</h1>

            <p classNmae="game-message">
                {winningLine
                    ? `${board[winningLine[0]]}の勝利！`
                    : isDraw
                    ? "引き分け！"
                    : `${turn}の番`
                }
            </p>

            <div className="game-board" role="group" aria-label="対戦盤">
                {board.map((mark, index) => (
                    <button
                    key={index}
                    type="button"
                    className={`game-cell ${winningLine?.includes(index) ? "winning-cell" : ""}`}
                    data-mark={mark}
                    aria-label={`${index + 1}番のマス、${mark || "空き"}`}
                    disabled={isFinished || mark !== ""}
                    onClick={() => play(index)}
                    >
                        {mark}
                    </button>
                ))}
            </div> 

            <button className="game-reset" type="button" onClick={reset}> 
                リセット
            </button>
        </main>
    );
}            

