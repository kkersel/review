import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import Skeleton from '../components/Skeleton.jsx';
import Header from '../components/common/Header';
import styles from './AdminScreen.module.scss';

const AdminScreen = () => {
 const navigate = useNavigate();
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useLocations, useCourts, useCreateLocation, useUpdateCourt, useUpdateLocation } = useApi();
  
  const { data: locationsData, isLoading: locationsLoading } = useLocations();
  const { data: courtsData, isLoading: courtsLoading } = useCourts();
  const createLocationMutation = useCreateLocation();
  const updateCourtMutation = useUpdateCourt();
  
  const locations = locationsData?.locations || [];
  const courts = courtsData?.courts || [];

  // Проверяем, является ли пользователь администратором
 const isAdmin = user?.is_admin || false;
  const loadingAdminStatus = user === null;

  if (loadingAdminStatus) {
    return (
      <div className={styles.adminScreen}>
        <Header title="Админ панель" />
        
        <div className={styles.content}>
          <Skeleton height="200px" borderRadius="var(--radius-lg)" style={{ marginBottom: 'var(--spacing-lg)' }} />
          <Skeleton height="400px" borderRadius="var(--radius-lg)" />
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={styles.adminScreen}>
        <Header title="Админ панель"/>
        
        <div className={styles.unauthorized}>
          <h3>Доступ запрещен</h3>
          <p>У вас нет прав администратора для просмотра этой страницы</p>
          <Button variant="primary" onClick={() => navigate('/')}>
            На главную
          </Button>
        </div>
      </div>
    );
  }

  
  const handleToggleCourtStatus = async (courtId, isActive) => {
    try {
      const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
      await updateCourtMutation.mutateAsync({
        courtId,
        updateData: { is_active: !isActive },
        initData
      });
    } catch (error) {
      console.error('Error updating court status:', error);
      showSnackBar('Ошибка при обновлении статуса корта: ' + error.message, 'error');
    }
  };

  if (locationsLoading || courtsLoading) {
    return (
      <div className={styles.adminScreen}>
        <Header title="Админ панель" showBackButton={true} />
        
        <div className={styles.content}>
          <Skeleton height="200px" borderRadius="var(--radius-lg)" style={{ marginBottom: 'var(--spacing-lg)' }} />
          <Skeleton height="400px" borderRadius="var(--radius-lg)" />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.adminScreen}>
      <Header title="Админ панель" showBackButton={true} />
      
      <div className={styles.adminControls}>
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3>Места</h3>
            <Link to="/admin/add-location">
              <Button variant="primary">
                Добавить место
              </Button>
            </Link>
          </div>
          
          <div className={styles.locationsList}>
            {locations.map(location => (
              <div key={location.id} className={styles.locationItem}>
                <div className={styles.locationInfo}>
                  <h4>{location.name}</h4>
                  <p>Адрес: {location.address}</p>
                  <p>Описание: {location.description}</p>
                </div>
                <div className={styles.locationActions}>
                  <Link to={`/admin/edit-location/${location.id}`}>
                    <Button variant="secondary" size="sm">
                      Редактировать
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3>Корты</h3>
            <Link to="/admin/add-court">
              <Button variant="primary">
                Добавить корт
              </Button>
            </Link>
          </div>
          
          <div className={styles.courtsList}>
            {courts.map(court => (
              <div key={court.id} className={styles.courtItem}>
                <div className={styles.courtInfo}>
                  <h4>{court.name}</h4>
                  <p>Место: {court.location?.name}</p>
                  <p>Тип: {court.court_type}</p>
                  <p>Описание: {court.description}</p>
                </div>
                
                <div className={styles.courtActions}>
                  <Link to={`/admin/edit-court/${court.id}`}>
                    <Button variant="secondary" size="sm" style={{marginBottom: '10px'}}>
                      Редактировать
                    </Button>
                  </Link>
                  <Button
                    variant={court.is_active ? 'danger' : 'success'}
                    size="sm"
                    onClick={() => handleToggleCourtStatus(court.id, court.is_active)}
                  >
                    {court.is_active ? 'Отключить' : 'Включить'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className={styles.section}>
          <h3>Статистика</h3>
          <div className={styles.stats}>
            <div className={styles.statItem}>
              <span>Всего мест:</span>
              <span>{locations.length}</span>
            </div>
            <div className={styles.statItem}>
              <span>Всего кортов:</span>
              <span>{courts.length}</span>
            </div>
            <div className={styles.statItem}>
              <span>Активных кортов:</span>
              <span>{courts.filter(c => c.is_active).length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminScreen;