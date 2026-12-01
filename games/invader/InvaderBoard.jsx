import { useEffect, useRef } from 'react'

function objectStyle({x, y, width, height}) {
    return {
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
    }
}

export default function InvaderBoard({
    width,
    height,
    player,
    enemies,
    bullet,
    enemyBullets,
    bonus,
    onKeyDown,
}) {
    const boardRef = useRef(null)

    useEffect(() => {
        boardRef.current?.focus({ preventScroll: true })
    }, [])

    return (
        <div
            ref={boardRef}
            tabIndex={0}
            aria-label="シューティングゲームの盤面"
            onKeyDown={onKeyDown}
            style={{
                position: 'relative',
                width,
                height,
                overflow: 'hidden',
                background: '#101827'
            }}
        >
            <div style={{ ...objectStyle(player), background: '#69e6a6'}} />

            {enemies.map((enemy) => (
                <div
                    key={enemy.id}
                    style={{ ...objectStyle(enemy), background:'coral' }}
                />
            ))}

            {bullet && (
                <div style={{ ...objectStyle(bullet), background: '#ffe066'}} />
            )}

            {bonus && (
                <div
                    style={{
                        ...objectStyle(bonus),
                        lineHeight: `${bonus.height}px`,
                        textAlign: 'center',
                    }}
                >
                    🛸
                </div>
            )}
            {enemyBullets.map((enemyBullet, index) => (
                <div
                    key={index}
                    style={{ ...objectStyle(enemyBullet), background: '#ff5252' }}
                />
            ))}
        </div>
    )
}