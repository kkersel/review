import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Header from '../components/common/Header';
import styles from './AddCourtScreen.module.scss';

const AddCourtScreen = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useLocations, useCreateCourt } = useApi();
  
  const [newCourt, setNewCourt] = useState({
    location_id: '',
    name: '',
    court_type: 'hard',
    description: '',
    image_url: ''
  });
  
  const { data: locationsData, isLoading: locationsLoading } = useLocations();
  const createCourtMutation = useCreateCourt();
  
  const locations = locationsData?.locations || [];

  // Проверяем, является ли пользователь администратором
 const isAdmin = user?.is_admin || false;
  const loadingAdminStatus = user === null;

  if (loadingAdminStatus) {
    return (
      <div className={styles.addCourtScreen}>
        <Header title="Добавить корт" showBackButton={true} />
        
        <div className={styles.content}>
          <div className={styles.loading}>Загрузка...</div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={styles.addCourtScreen}>
        <Header title="Добавить корт" showBackButton={true} />
        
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

  const handleAddCourt = async () => {
    try {
      const courtData = {
        ...newCourt,
        location_id: parseInt(newCourt.location_id),
        court_type: newCourt.court_type
      };
      
      const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
      await createCourtMutation.mutateAsync({
        courtData,
        initData
      });
      
      // После успешного добавления возвращаемся в админку
      navigate('/admin');
    } catch (error) {
      console.error('Error adding court:', error);
      showSnackBar('Ошибка при добавлении корта: ' + error.message, 'error');
    }
  };

  return (
    <div className={styles.addCourtScreen}>
      <Header title="Добавить корт" showBackButton={true} />
      
      <div className={styles.content}>
        <div className={styles.form}>
          <Input
            label="Название"
            value={newCourt.name}
            onChange={(e) => setNewCourt({...newCourt, name: e.target.value})}
            placeholder="Введите название корта"
          />
          
          <Input
            label="Место"
            type="select"
            value={newCourt.location_id}
            onChange={(e) => setNewCourt({...newCourt, location_id: e.target.value})}
          >
            <option value="">Выберите место</option>
            {locations.map(location => (
              <option key={location.id} value={location.id}>{location.name}</option>
            ))}
          </Input>
          
          <Input
            label="Тип покрытия"
            type="select"
            value={newCourt.court_type}
            onChange={(e) => setNewCourt({...newCourt, court_type: e.target.value})}
          >
            <option value="hard">Хард</option>
            <option value="clay">Грунт</option>
            <option value="grass">Трава</option>
            <option value="carpet">Ковер</option>
          </Input>
          
          <Input
            label="Описание"
            value={newCourt.description}
            onChange={(e) => setNewCourt({...newCourt, description: e.target.value})}
            placeholder="Введите описание корта"
            multiline
            rows={3}
          />
          
          <Input
            label="URL изображения"
            value={newCourt.image_url}
            onChange={(e) => setNewCourt({...newCourt, image_url: e.target.value})}
            placeholder="Введите URL изображения корта"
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
              onClick={handleAddCourt}
              disabled={createCourtMutation.isLoading}
            >
              {createCourtMutation.isLoading ? 'Создание...' : 'Создать'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddCourtScreen;