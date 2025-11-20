import React from 'react';
import styles from './Switch.module.scss';

const Switch = ({ checked, onChange, disabled = false, className = '' }) => {
  return (
    <label className={`${styles.switch} ${className}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className={styles.input}
      />
      <span className={`${styles.slider} ${disabled ? styles.disabled : ''}`}></span>
    </label>
  );
};

export default Switch;