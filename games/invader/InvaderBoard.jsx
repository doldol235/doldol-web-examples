function objectStyle({x, y, width, height}) {
    return {
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
    }
}

export default function InvaderBpard({
    width,
    height,
    player,
    enemies,
    bullet,
    bonus,
    onKeyDown,
}) {
    return (
        <div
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
                        lineHeight: '${bonus.height}px',
                        textAlign: 'center',
                    }}
                >
                    🛸
                </div>
            )}
        </div>
    )
}