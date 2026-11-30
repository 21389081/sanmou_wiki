import styles from './battlefield.module.css';

export default function BattlefieldLoading() {
    return <div className={styles.loading} role='status' aria-live='polite'>
        <div className={styles.loadingTitle} />
        <p>正在載入戰場環境…</p>
        {[0, 1, 2].map(index => <div className={styles.loadingRow} key={index} />)}
    </div>;
}
