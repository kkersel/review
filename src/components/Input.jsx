import React from 'react';
import styles from './Input.module.scss';

// Генерируем уникальный ID для каждого инстанса компонента
let inputCounter = 0;

const Input = ({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  error,
  multiline = false,
  rows = 3,
  disabled = false,
  id,
  name,
  children, // для option элементов в select
 ...props
}) => {
  // Обработка значений, чтобы избежать ошибки React #137
  const safeValue = value !== undefined && value !== null ? value : '';
  
  // Генерируем уникальный ID, если он не предоставлен
  const inputId = id || `input-${++inputCounter}`;
  
  let inputElement;
  
  if (type === 'select') {
    inputElement = (
      <select
        id={inputId}
        name={name || inputId}
        value={safeValue}
        onChange={onChange}
        className={`${styles.input} ${styles.select} ${error ? styles.error : ''} ${disabled ? styles.disabled : ''}`}
        disabled={disabled}
        {...props}
      >
        {children}
      </select>
    );
  } else if (multiline) {
    inputElement = (
      <textarea
        id={inputId}
        name={name || inputId}
        value={safeValue}
        onChange={onChange}
        placeholder={placeholder}
        className={`${styles.input} ${styles.textarea} ${error ? styles.error : ''} ${disabled ? styles.disabled : ''}`}
        rows={rows}
        disabled={disabled}
        {...props}
      />
    );
 } else {
    inputElement = (
      <input
        id={inputId}
        name={name || inputId}
        type={type}
        value={safeValue}
        onChange={onChange}
        placeholder={placeholder}
        className={`${styles.input} ${error ? styles.error : ''} ${disabled ? styles.disabled : ''}`}
        disabled={disabled}
        {...props}
      />
    );
  }

  return (
    <div className={styles.inputContainer}>
      {label && <label htmlFor={inputId} className={styles.label}>{label}</label>}
      {inputElement}
      {error && <div className={styles.errorMessage}>{error}</div>}
    </div>
  );
};

export default Input;