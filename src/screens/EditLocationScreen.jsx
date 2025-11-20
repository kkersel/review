import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Header from '../components/common/Header';
import styles from './EditLocationScreen.module.scss';

const EditLocationScreen = () => {
  const navigate = useNavigate();
  const { locationId } = useParams();
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useLocations, useUpdateLocation } = useApi();
  
  const { data: locationsData, isLoading: locationsLoading } = useLocations();
  const updateLocationMutation = useUpdateLocation();
  
  const [location, setLocation] = useState({
    name: '',
    address: '',
    description: '',
    is_active: true
  });
  
 const [isLoading, setIsLoading] = useState(true);

  // Проверяем, является ли пользователь администратором
  const isAdmin = user?.is_admin || false;
 const loadingAdminStatus = user === null;

  useEffect(() => {
    if (locationsData && locationId) {
      const foundLocation = locationsData.locations.find(loc => loc.id === parseInt(locationId));
      if (foundLocation) {
        setLocation({
          name: foundLocation.name || '',
          address: foundLocation.address || '',
          description: foundLocation.description || '',
          is_active: foundLocation.is_active !== undefined ? foundLocation.is_active : true
        });
      }
      setIsLoading(false);
    }
  }, [locationsData, locationId]);

  if (loadingAdminStatus || isLoading || locationsLoading) {
    return (
      <div className={styles.editLocationScreen}>
        <Header title="Редактировать место" showBackButton={true} />
        
        <div className={styles.content}>
          <div className={styles.loading}>Загрузка...</div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={styles.editLocationScreen}>
        <Header title="Редактировать место" showBackButton={true} />
        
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

  const handleUpdateLocation = async () => {
    try {
      const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
      await updateLocationMutation.mutateAsync({
        locationId: parseInt(locationId),
        updateData: location,
        initData
      });
      
      // После успешного обновления возвращаемся в админку
      navigate('/admin');
    } catch (error) {
      console.error('Error updating location:', error);
      showSnackBar('Ошибка при обновлении места: ' + error.message, 'error');
    }
  };

  const handleCancel = () => {
    navigate('/admin');
  };

  return (
    <div className={styles.editLocationScreen}>
      <Header title="Редактировать место" showBackButton={true} />

      <div className={styles.content}>
        <div className={styles.form}>
          <Input
            label="Название"
            value={location.name}
            onChange={(e) => setLocation({...location, name: e.target.value})}
            placeholder="Введите название места"
          />
          <Input
            label="Адрес"
            value={location.address}
            onChange={(e) => setLocation({...location, address: e.target.value})}
            placeholder="Введите адрес места"
          />
          <Input
            label="Описание"
            value={location.description}
            onChange={(e) => setLocation({...location, description: e.target.value})}
            placeholder="Введите описание места"
            multiline
            rows={3}
          />
          <Input
            label="Активное"
            type="checkbox"
            checked={location.is_active}
            onChange={(e) => setLocation({...location, is_active: e.target.checked})}
          />
          <div className={styles.statusInfo}>
            <p>Статус: <span className={location.is_active ? styles.active : styles.inactive}>
              {location.is_active ? 'Активное' : 'Неактивное'}
            </span></p>
          </div>

          <div className={styles.actions}>
            <Button 
              variant="secondary" 
              onClick={handleCancel}
            >
              Отмена
            </Button>
            <Button 
              variant="primary" 
              onClick={handleUpdateLocation}
              disabled={updateLocationMutation.isLoading}
            >
              {updateLocationMutation.isLoading ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditLocationScreen;