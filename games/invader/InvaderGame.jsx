import { useEffect, useState } from 'react'
import InvaderBoard from './InvaderBoard'
import './InvaderGame.css'

const BOARD_WIDTH = 320
const BOARD_HEIGHT = 380

const PLAYER_WIDTH = 36
const PLAYER_HEIGHT = 16
const PLAYER_Y = BOARD_HEIGHT - PLAYER_HEIGHT - 20
const PLAYER_STEP = 10

const BULLET_WIDTH = 4
const BULLET_HEIGHT = 12
const BULLET_SPEED = 300 // px/秒

const ENEMY_GAP = 10
const ENEMY_SHOT_INTERVAL_MS = 2_000
const ENEMY_BULLET_WIDTH = 5
const ENEMY_BULLET_HEIGHT = 12
const ENEMY_BULLET_SPEED = 160 // px/秒
const ENEMY_ROWS = 2
const ENEMY_ROW_SPACING = 30
const ENEMY_START_Y = 68
const ENEMY_ONE_WAY_MS = 5_000
const ENEMY_POINTS = 100

const BONUS_WIDTH = 32
const BONUS_HEIGHT = 24
const BONUS_Y = 12
const BONUS_INTERVAL_MS = 30_000
const BONUS_CROSSING_MS = 4_000
const BONUS_POINTS = 300

const POINTS_PER_SPEED_UP = 100

const MAX_ROUNDS = 4

function createFormation(round) {
    const columns = 5
    const rows = round + 1
    const width = 28 - (round - 1) * 3
    const height = 20 - (round - 1) * 2
    const formationWidth = columns * width + (columns - 1) * ENEMY_GAP

    const enemies = Array.from({ length: columns * rows 
    }, (_, id) => ({
        id,
        x: (id % columns) * (width + ENEMY_GAP),
        y: Math.floor(id / columns) * ENEMY_ROW_SPACING,
        width,
        height,
    }))

    return { enemies, formationWidth }
}

const INITIAL_GAME = {
    ...createFormation(1),
    round: 1,
    roundStartedAtMs: 0,
    cleared: false,
    gameOver: false,
    playerX: (BOARD_WIDTH - PLAYER_WIDTH) / 2,
    bullet: null,
    enemyBullets: [],
    nextEnemyShotAtMs: ENEMY_SHOT_INTERVAL_MS,
    score: 0,
    elapsedMs: 0,
    forwardProgress: 0,
    defeatedBonusCycle: null,
}

function getEnemyPosition(enemy, { elapsedMs, roundStartedAtMs, forwardProgress, formationWidth }) {
    // 片道5秒で 0 → 1、次の5秒で 1 → 0 に戻る
    const roundElapsedMs = elapsedMs - roundStartedAtMs
    const phase = (roundElapsedMs % (ENEMY_ONE_WAY_MS * 2)) / ENEMY_ONE_WAY_MS
    const progress = 1 - Math.abs(1 - phase)

    return {
        ...enemy,
        x: enemy.x + (BOARD_WIDTH - formationWidth) * progress,
        y: enemy.y + ENEMY_START_Y + Math.floor(forwardProgress),
    }
}

function getBonusPosition({ elapsedMs, defeatedBonusCycle }) {
    const cycle = Math.floor(elapsedMs / BONUS_INTERVAL_MS)
    const timeInCycle = elapsedMs % BONUS_INTERVAL_MS

    if (
        cycle === 0 ||
        cycle === defeatedBonusCycle ||
        timeInCycle >= BONUS_CROSSING_MS
    ) {
        return null
    }

    return {
        cycle,
        x: -BONUS_WIDTH +
            (BOARD_WIDTH + BONUS_WIDTH) * (timeInCycle / BONUS_CROSSING_MS),
        y: BONUS_Y,
        width: BONUS_WIDTH,
        height: BONUS_HEIGHT,
    }
}

function overlaps(a, b) {
    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    )
}

function getPlayerPosition(playerX) {
    return {
        x: playerX,
        y: PLAYER_Y,
        width: PLAYER_WIDTH,
        height: PLAYER_HEIGHT,
    }
}

function advanceEnemyAttack(game, frameElapsedMs) {
    const player = getPlayerPosition(game.playerX)
    const distance = ENEMY_BULLET_SPEED * (frameElapsedMs / 1000)

    const enemyBullets = game.enemyBullets
        .map((bullet) => ({ ...bullet, y: bullet.y + distance }))
        .filter((bullet) => bullet.y < BOARD_HEIGHT)

    if (enemyBullets.some((bullet) => overlaps(bullet, player))) {
        return { ...game, enemyBullets, gameOver: true }
    }

    if (game.elapsedMs < game.nextEnemyShotAtMs || game.enemies.length === 0) {
        return { ...game, enemyBullets }
    }

    const playerCenterX = player.x + player.width / 2
    const distanceToPlayer = (enemy) =>
        Math.abs(enemy.x + enemy.width / 2 - playerCenterX)

    const shooter = game.enemies
        .map((enemy) => getEnemyPosition(enemy, game))
        .reduce((closest, enemy) => {
            if (enemy.y > closest.y) return enemy

            if (
                enemy.y === closest.y &&
                distanceToPlayer(enemy) < distanceToPlayer(closest)
            ) {
                return enemy
            }

            return closest
        })

    const bullet = {
        x: shooter.x + (shooter.width - ENEMY_BULLET_WIDTH) / 2,
        y: shooter.y + shooter.height,
        width: ENEMY_BULLET_WIDTH,
        height: ENEMY_BULLET_HEIGHT,
    }

    return {
        ...game,
        enemyBullets: [...enemyBullets, bullet],
        nextEnemyShotAtMs: game.elapsedMs + ENEMY_SHOT_INTERVAL_MS,
    }
}

function advanceGame(game, frameElapsedMs) {
    if (game.cleared||game.gameOver) return game
    const speedUpCount = Math.floor(game.score / POINTS_PER_SPEED_UP)
    const enemyStepMs = Math.max(1_000, 10_000 - speedUpCount * 1_000)

    const next = advanceEnemyAttack(
        {
            ...game,
            elapsedMs: game.elapsedMs + frameElapsedMs,
            forwardProgress: 
                game.forwardProgress + frameElapsedMs / enemyStepMs,
        },
        frameElapsedMs,
    )

    if (next.gameOver || game.bullet === null) return next

    const bullet = {
        ...game.bullet,
        y: game.bullet.y - BULLET_SPEED * (frameElapsedMs / 1000),
    }

    const hitEnemy = game.enemies.find((enemy) =>
        overlaps(bullet, getEnemyPosition(enemy, next)),
    )

    if (hitEnemy) {
        const remainingEnemies = game.enemies.filter(
            (enemy) => enemy.id !== hitEnemy.id,
        )
        const afterHit = {
            ...next,
            bullet: null,
            enemies: remainingEnemies,
            score: game.score + ENEMY_POINTS,
        }

        if (remainingEnemies.length > 0) return afterHit

        if (game.round === MAX_ROUNDS) {
            return { ...afterHit, cleared: true}
        }

        return {
            ...afterHit,
            ...createFormation(game.round + 1),
            round: game.round + 1,
            roundStartedAtMs: next.elapsedMs,
            forwardProgress: 0,
            enemyBullets: [],
            nextEnemyShotAtMs: next.elapsedMs + ENEMY_SHOT_INTERVAL_MS,
        }
    }

    const bonus = getBonusPosition(next)

    if (bonus && overlaps(bullet, bonus)) {
        return {
            ...next,
            bullet: null,
            score: game.score + BONUS_POINTS,
            defeatedBonusCycle: bonus.cycle,
        }
    }

    return {
        ...next,
        bullet: bullet.y + bullet.height <= 0 ? null : bullet,
    }
}

export default function InvaderGame() {
    const [game, setGame] = useState(INITIAL_GAME)
    const [started, setStarted] = useState(false)
    const finished = game.cleared || game.gameOver

    useEffect(() => {
        if (!started || finished) return

        const animation = {
            previousTime: performance.now(),
            frameId: null,
        }

        function animate(now) {
            const frameElapsedMs = Math.max(0, now - animation.previousTime)
            animation.previousTime = now

            setGame((current) => advanceGame(current, frameElapsedMs))
            animation.frameId = requestAnimationFrame(animate)
        }

        animation.frameId = requestAnimationFrame(animate)
        return () => cancelAnimationFrame(animation.frameId)
    }, [started, finished])

    function handleKeyDown(event) {
        if (finished) return
        if (event.code === 'Space') {
            event.preventDefault()
            if (event.repeat) return

            setGame((current) => {
                if (current.bullet !== null) return current

                return {
                    ...current,
                    bullet: {
                        x: current.playerX + (PLAYER_WIDTH - BULLET_WIDTH) / 2,
                        y: PLAYER_Y - BULLET_HEIGHT,
                        width: BULLET_WIDTH,
                        height: BULLET_HEIGHT,
                    },
                }
            })
            return
        }

        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

        event.preventDefault()
        const distance = event.key === 'ArrowLeft' ? -PLAYER_STEP : PLAYER_STEP

        setGame((current) => ({
            ...current,
            playerX: Math.max(
                0,
                Math.min(current.playerX + distance, BOARD_WIDTH - PLAYER_WIDTH),
            ),
        }))
    }

    const enemies = game.enemies.map((enemy) => getEnemyPosition(enemy, game))
    const bonus = getBonusPosition(game)

    return (
        <section className="invader-game">
            {!started && (
                <div className="game-start">
                    <h2>ゲームスタート</h2>
                    <p>全4ラウンドの敵を倒そう</p>
                    <p>← → で移動、スペースで発射</p>
                    <button type="button" onClick={() => setStarted(true)}>
                        スタート
                    </button>
                </div>
            )}

            {started && !finished && (
                <>
                    <p>
                        ラウンド {game.round} / {MAX_ROUNDS}
                        {' ・ '}スコア：{game.score}点
                        {' ・ '}残りの通常敵:{enemies.length}体
                    </p>
                    <InvaderBoard
                        width={BOARD_WIDTH}
                        height={BOARD_HEIGHT}
                        player={getPlayerPosition(game.playerX)}
                        enemies={enemies}
                        bullet={game.bullet}
                        enemyBullets={game.enemyBullets}
                        bonus={bonus}
                        onKeyDown={handleKeyDown}
                    />
                </>
            )}
            
            {started && finished && (
                <div className="game-result">
                    <h2>{game.cleared ? 'ゲームクリア！' : 'ゲームオーバー'}</h2>
                    <p>最終スコア：{game.score}点</p>
                    <button type="button" onClick={() => {setGame(INITIAL_GAME)
                        setStarted(false)}}
                    >
                        スタート画面に戻る
                    </button>
                </div>
            )}
        </section>
    )
}