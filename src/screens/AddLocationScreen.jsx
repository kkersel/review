import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Header from '../components/common/Header';
import styles from './AddLocationScreen.module.scss';

const AddLocationScreen = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useCreateLocation } = useApi();
  const createLocationMutation = useCreateLocation();

  const [newLocation, setNewLocation] = useState({
    name: '',
    address: '',
    description: ''
  });

  // Проверяем, является ли пользователь администратором
  const isAdmin = user?.is_admin || false;
  const loadingAdminStatus = user === null;

  if (loadingAdminStatus) {
    return (
      <div className={styles.addLocationScreen}>
        <Header title="Добавить новое место" showBackButton={true} />
        
        <div className={styles.content}>
          <div className={styles.loading}>Загрузка...</div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={styles.addLocationScreen}>
        <Header title="Добавить новое место" showBackButton={true} />
        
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

  const handleAddLocation = async () => {
    try {
      const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
      await createLocationMutation.mutateAsync({
        locationData: newLocation,
        initData
      });
      
      // После успешного добавления возвращаемся в админку
      navigate('/admin');
    } catch (error) {
      console.error('Error adding location:', error);
      showSnackBar('Ошибка при добавлении места: ' + error.message, 'error');
    }
  };

  return (
    <div className={styles.addLocationScreen}>
      <Header title="Добавить новое место" showBackButton={true} />

      <div className={styles.content}>
        <div className={styles.form}>
          <Input
            label="Название"
            value={newLocation.name}
            onChange={(e) => setNewLocation({...newLocation, name: e.target.value})}
            placeholder="Введите название места"
          />
          <Input
            label="Адрес"
            value={newLocation.address}
            onChange={(e) => setNewLocation({...newLocation, address: e.target.value})}
            placeholder="Введите адрес места"
          />
          <Input
            label="Описание"
            value={newLocation.description}
            onChange={(e) => setNewLocation({...newLocation, description: e.target.value})}
            placeholder="Введите описание места"
            multiline
            rows={3}
          />

          <div className={styles.actions}>
            <Button 
              variant="secondary" 
              onClick={() => navigate('/admin')}
            >
              Отмена
            </Button>
            <Button 
              variant="primary" 
              onClick={handleAddLocation}
              disabled={createLocationMutation.isLoading}
            >
              {createLocationMutation.isLoading ? 'Создание...' : 'Создать'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddLocationScreen;