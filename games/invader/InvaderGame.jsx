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

const ENEMY_COLUMNS = 5
const ENEMY_ROWS = 2
const ENEMY_WIDTH = 28
const ENEMY_HEIGHT = 20
const ENEMY_COLUMN_SPACING = 38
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
const FORMATION_WIDTH =
    (ENEMY_COLUMNS - 1) * ENEMY_COLUMN_SPACING + ENEMY_WIDTH

const INITIAL_ENEMIES = Array.from(
    { length: ENEMY_COLUMNS * ENEMY_ROWS },
    (_, id) => ({
        id,
        x: (id % ENEMY_COLUMNS) * ENEMY_COLUMN_SPACING,
        y: Math.floor(id / ENEMY_COLUMNS) * ENEMY_ROW_SPACING,
        width: ENEMY_WIDTH,
        height: ENEMY_HEIGHT,
    }),
)

const INITIAL_GAME = {
    playerX: (BOARD_WIDTH - PLAYER_WIDTH) / 2,
    bullet: null,
    enemies: INITIAL_ENEMIES,
    score: 0,
    elapsedMs: 0,
    forwardProgress: 0,
    defeatedBonusCycle: null,
}

function getEnemyPosition(enemy, { elapsedMs, forwardProgress }) {
    // 片道5秒で 0 → 1、次の5秒で 1 → 0 に戻る
    const phase = (elapsedMs % (ENEMY_ONE_WAY_MS * 2)) / ENEMY_ONE_WAY_MS
    const progress = 1 - Math.abs(1 - phase)

    return {
        ...enemy,
        x: enemy.x + (BOARD_WIDTH - FORMATION_WIDTH) * progress,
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

function advanceGame(game, frameElapsedMs) {
    const speedUpCount = Math.floor(game.score / POINTS_PER_SPEED_UP)
    const enemyStepMs = Math.max(1_000, 10_000 - speedUpCount * 1_000)

    const next = {
        ...game,
        elapsedMs: game.elapsedMs + frameElapsedMs,
        forwardProgress: game.forwardProgress + frameElapsedMs / enemyStepMs,
    }

    if (game.bullet === null) return next

    const bullet = {
        ...game.bullet,
        y: game.bullet.y - BULLET_SPEED * (frameElapsedMs / 1000),
    }

    const hitEnemy = game.enemies.find((enemy) =>
        overlaps(bullet, getEnemyPosition(enemy, next)),
    )

    if (hitEnemy) {
        return {
            ...next,
            bullet: null,
            enemies: game.enemies.filter((enemy) => enemy.id !== hitEnemy.id),
            score: game.score + ENEMY_POINTS,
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

    useEffect(() => {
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
    }, [])

    function handleKeyDown(event) {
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
        <section>
            <h1>インベーダー風シューティングゲーム</h1>
            <p>盤面をクリックし、← → で移動、スペースで発射します。</p>
            <p>スコア：{game.score}点 / 残りの通常敵：{enemies.length}体</p>

            <InvaderBoard
                width={BOARD_WIDTH}
                height={BOARD_HEIGHT}
                player={{
                    x: game.playerX,
                    y: PLAYER_Y,
                    width: PLAYER_WIDTH,
                    height: PLAYER_HEIGHT,
                }}
                enemies={enemies}
                bullet={game.bullet}
                bonus={bonus}
                onKeyDown={handleKeyDown}
            />
        </section>
    )
}