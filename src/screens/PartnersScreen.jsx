import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import PartnerCard from '../components/common/PartnerCard';
import Button from '../components/Button.jsx';
import Switch from '../components/Switch.jsx';
import Skeleton from '../components/Skeleton.jsx';
import Header from '../components/common/Header';
import styles from './PartnersScreen.module.scss';

const PartnersScreen = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useUsers, useUpdateUser } = useApi();
  
  const { data: partnersData, isLoading: partnersLoading } = useUsers();
  const updateUserMutation = useUpdateUser();
  
  const [searchingPartner, setSearchingPartner] = useState(user?.is_searching_partner || false);
  
  // Обновляем состояние при изменении данных пользователя
  React.useEffect(() => {
    if (user) {
      setSearchingPartner(user.is_searching_partner || false);
    }
  }, [user]);
  
  const partners = partnersData?.users || [];
   
  const handleToggleSearching = async () => {
    if (!user) return;
    
    const newSearchingStatus = !searchingPartner;
    
    try {
      const actualInitData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
      await updateUserMutation.mutateAsync({
        userId: user.id,
        updateData: { is_searching_partner: newSearchingStatus },
        initData: actualInitData
      });
      
      // Обновляем состояние локально
      setSearchingPartner(newSearchingStatus);
      
      // Обновляем данные пользователя
      await refreshUser();
    } catch (error) {
      console.error('Error updating searching status:', error);
      showSnackBar('Ошибка при обновлении статуса поиска партнера: ' + (error.message || 'Неизвестная ошибка'), 'error');
      // В случае ошибки, возвращаем предыдущее состояние
      setSearchingPartner(searchingPartner);
    }
  };

  if (partnersLoading) {
    return (
      <div className={styles.partnersScreen}>
        <Header title="Партнеры для игры"/>
        
        <div className={styles.content}>
          {[...Array(3)].map((_, index) => (
            <Skeleton key={index} height="120px" borderRadius="var(--radius-lg)" style={{ marginBottom: 'var(--spacing-sm)' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.partnersScreen}>
      <Header title="Партнеры для игры" />
      
      <div className={styles.searchToggle}>
        <span>Искать партнера для игры</span>
        <Switch
          checked={searchingPartner}
          onChange={handleToggleSearching}
          disabled={updateUserMutation.isLoading}
        />
      </div>
      
      {!user?.ntrp_level && (
        <div className={styles.ntrpPrompt}>
          <p>Для поиска партнеров по игре установите свой уровень NTRP в профиле</p>
          <Button variant="primary" onClick={() => navigate('/profile')}>
            Перейти в профиль
          </Button>
        </div>
      )}
      
      <div className={styles.partnersList}>
        {partners.length > 0 ? (
          partners.map(partner => (
            <PartnerCard 
              key={partner.id} 
              user={partner} 
            />
          ))
        ) : (
          <div className={styles.emptyState}>
            <p>Нет пользователей, ищущих партнера для игры</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PartnersScreen;