import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';
import Button from '../components/Button.jsx';
import ProfileCard from '../components/common/ProfileCard';
import Header from '../components/common/Header';
import styles from './ProfileScreen.module.scss';

const NTRP_LEVELS_DESCRIPTION = [
  { level: 1.0, description: "Новичок: Основы игры, медленный темп, ограниченный контроль." },
  { level: 1.5, description: "Начинающий: Начальные навыки, нестабильные удары, медленный темп." },
  { level: 2.0, description: "Начинающий+: Простые удары, непоследовательность, медленный темп." },
  { level: 2.5, description: "Начинающий++: Более развитые навыки, начинает понимать игру." },
  { level: 3.0, description: "Интермедиа: Более стабильная подача, может вести розыгрыш." },
  { level: 3.5, description: "Интермедиа+: Лучшее понимание игры, более агрессивная подача." },
  { level: 4.0, description: "Интермедиа++: Хорошая техника, начинает использовать тактику." },
  { level: 4.5, description: "Продвинутый: Стабильная игра, развитые тактические навыки." },
  { level: 5.0, description: "Продвинутый+: Отличная техника, опыт в соревнованиях." },
  { level: 5.5, description: "Продвинутый++: Очень агрессивная игра, высокий уровень." },
  { level: 6.0, description: "Элитный: Профессиональная техника, опыт в турнирах." },
  { level: 6.5, description: "Элитный+: Очень высокий уровень игры." },
  { level: 7.0, description: "Профессионал: Международный уровень." }
];

const ProfileScreen = () => {
  const navigate = useNavigate();
  const { user: authUser, refreshUser } = useAuth();
  const { useUser } = useApi();
  const { theme, toggleTheme } = useTheme();
  
  // Используем хук для получения актуальных данных пользователя
  const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
  const { data: userData, isLoading: userLoading } = useUser(initData);
  const displayUser = userData?.user || authUser;
  
  const [showNtrpHelp, setShowNtrpHelp] = useState(false);

  if (userLoading || !displayUser) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingSpinner}></div>
        <p>Загрузка профиля...</p>
      </div>
    );
  }

  return (
    <div className={styles.profileScreen}>
      <Header title="Профиль" />
      
      <div className={styles.profileContent}>
        <ProfileCard user={displayUser} />
        
        <div className={styles.profileDetails}>
          <div className={styles.detailItem}>
            <span className={styles.label}>Описание:</span>
            <div className={styles.descriptionContainer}>
              <span className={styles.descriptionValue}>
                {displayUser.description || 'Нет описания'}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/profile/edit', { state: { editType: 'description' } })}
                className={styles.editButton}
              >
                Редактировать
              </Button>
            </div>
          </div>
          
          <div className={styles.detailItem}>
            <span className={styles.label}>Уровень NTRP:</span>
            <div className={styles.ntrpContainer}>
              <span className={styles.ntrpValue}>
                {displayUser.ntrp_level ? displayUser.ntrp_level : 'Не указан'}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/profile/edit', { state: { editType: 'ntrp' } })}
                className={styles.editButton}
              >
                Изменить
              </Button>
              <button
                className={styles.ntrpHelpButton}
                onClick={() => setShowNtrpHelp(!showNtrpHelp)}
                title="Объяснение уровней игры"
              >
                ?
              </button>
            </div>
          </div>
          
          <div className={styles.detailItem}>
            <span className={styles.label}>Тема приложения:</span>
            <div className={styles.themeContainer}>
              <span className={styles.themeValue}>
                {theme === 'dark' ? 'Темная' : 'Светлая'}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                className={styles.themeButton}
              >
                Сменить
              </Button>
            </div>
          </div>
        </div>
      
        {showNtrpHelp && (
          <div className={styles.ntrpHelp}>
            <h4>Шкала уровней NTRP</h4>
            <ul>
              {NTRP_LEVELS_DESCRIPTION.map(item => (
                <li key={item.level}>
                  <strong>{item.level}:</strong> {item.description}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileScreen;