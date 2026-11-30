'use client';

import styles from './battlefield.module.css';

export default function BattlefieldError({ reset }: { reset: () => void }) {
    return <div className={styles.page}>
        <div className={styles.empty} role='alert'>
            <h1>暫時無法載入戰場環境</h1>
            <p>資料讀取失敗，請稍後再試。</p>
            <button type='button' onClick={reset}>重新載入</button>
        </div>
    </div>;
}
