import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import { apiClient } from '../api/client';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Header from '../components/common/Header';
import styles from './EditProfileScreen.module.scss';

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

const EditProfileScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user: authUser, refreshUser } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useUpdateUser } = useApi();
  const [newDescription, setNewDescription] = useState('');
  const [selectedNtrpLevel, setSelectedNtrpLevel] = useState(null);
  const [showNtrpHelp, setShowNtrpHelp] = useState(false);
  
  const editType = location.state?.editType || 'description'; // 'description' or 'ntrp'
  
  const updateUserMutation = useUpdateUser();
  
  useEffect(() => {
    if (authUser) {
      setNewDescription(authUser.description || '');
      // Ensure the ntrp_level is set as a string to match the expected format
      setSelectedNtrpLevel(authUser.ntrp_level ? String(authUser.ntrp_level) : null);
    }
  }, [authUser]);
  
  const handleSave = async () => {
    if (!authUser) return;
    
    try {
      const updateData = {};
      
      if (editType === 'description') {
        updateData.description = newDescription;
      } else if (editType === 'ntrp') {
        console.log('Processing NTRP level update:', selectedNtrpLevel);
        if (selectedNtrpLevel !== null && selectedNtrpLevel !== '') {
          // Convert the selected level to number format and validate
          const numericLevel = Number(selectedNtrpLevel);
          console.log('Numeric level for validation:', numericLevel);
          if (isNaN(numericLevel) || numericLevel < 1.0 || numericLevel > 7.0) {
            showSnackBar('Пожалуйста, выберите корректный уровень NTRP (от 1.0 до 7.0)', 'error');
            return;
          }
          
          // Проверяем, что значение имеет правильный шаг (0.5)
          const multiplied = numericLevel * 2;
          if (!Number.isInteger(multiplied)) {
            showSnackBar('Пожалуйста, выберите корректный уровень NTRP (с шагом 0.5)', 'error');
            return;
          }
          
          updateData.ntrp_level = numericLevel;
        } else {
          updateData.ntrp_level = null; // Allow null value for ntrp_level
        }
        console.log('Final updateData.ntrp_level:', updateData.ntrp_level);
      }
      
      await updateUserMutation.mutateAsync({
        userId: authUser.id,
        updateData,
        initData: window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData')
      });
      
      // Обновляем кэш API клиента
      await refreshUser();
      navigate('/profile');
    } catch (error) {
      console.error('Error updating profile:', error);
      showSnackBar('Ошибка при обновлении профиля: ' + (error.message || 'Неизвестная ошибка'), 'error');
    }
  };
  
  
  // Генерация уровней NTRP (от 1.0 до 7.0 с шагом 0.5)
  const ntrpLevels = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0, 6.5, 7.0];
  
  const title = editType === 'description' ? 'Изменить описание' : 'Изменить уровень NTRP';
  
  return (
    <div className={styles.editProfileScreen}>
      <Header title={title} showBackButton={true} onBack={() => navigate('/profile')} />
      
      <div className={styles.content}>
        {editType === 'description' ? (
          <div className={styles.descriptionSection}>
            <Input
              label="Описание"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Расскажите о себе"
              multiline
              rows={6}
              className={styles.descriptionInput}
            />
          </div>
        ) : (
          <div className={styles.ntrpSection}>
            <p className={styles.ntrpDescription}>
              Уровень NTRP (National Tennis Rating Program) — это система рейтинга теннисистов от 1.0 до 7.0,
              где 1.0 — новичок, а 7.0 — профессионал.
            </p>
            
            <div className={styles.ntrpSelector}>
              <Input
                label="Выберите ваш уровень:"
                type="select"
                value={selectedNtrpLevel || ''}
                onChange={(e) => setSelectedNtrpLevel(e.target.value ? parseFloat(e.target.value) : null)}
                className={styles.ntrpSelect}
              >
                <option value="">Не указан</option>
                {ntrpLevels.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </Input>
            </div>
            
            <div className={styles.ntrpHelpButtonContainer}>
              <Button
                variant="outline"
                onClick={() => setShowNtrpHelp(!showNtrpHelp)}
                className={styles.ntrpHelpButton}
              >
                {showNtrpHelp ? 'Скрыть объяснение' : 'Объяснение уровней'}
              </Button>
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
        )}
        
        <div className={styles.actions}>
          <Button 
            variant="secondary" 
            onClick={() => navigate('/profile')}
          >
            Отмена
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={updateUserMutation.isLoading || (editType === 'ntrp' && selectedNtrpLevel === null && selectedNtrpLevel !== 0)}
          >
            {updateUserMutation.isLoading ? 'Сохранение...' : 'Сохранить'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EditProfileScreen;