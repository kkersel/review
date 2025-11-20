import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { useSnackBar } from '../hooks/useSnackBar.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Header from '../components/common/Header';
import styles from './EditCourtScreen.module.scss';

const EditCourtScreen = () => {
  const navigate = useNavigate();
  const { courtId } = useParams();
  const { user } = useAuth();
  const { showSnackBar } = useSnackBar();
  const { useCourts, useLocations, useUpdateCourt } = useApi();
  
  const { data: courtsData, isLoading: courtsLoading } = useCourts();
  const { data: locationsData, isLoading: locationsLoading } = useLocations();
  const updateCourtMutation = useUpdateCourt();
  
  const [court, setCourt] = useState({
    location_id: '',
    name: '',
    court_type: 'hard',
    description: '',
    image_url: '',
    is_active: true
  });
  
 const [isLoading, setIsLoading] = useState(true);

  // Проверяем, является ли пользователь администратором
  const isAdmin = user?.is_admin || false;
 const loadingAdminStatus = user === null;

  useEffect(() => {
    if (courtsData && courtId) {
      const foundCourt = courtsData.courts.find(c => c.id === parseInt(courtId));
      if (foundCourt) {
        setCourt({
          location_id: foundCourt.location_id || '',
          name: foundCourt.name || '',
          court_type: foundCourt.court_type || 'hard',
          description: foundCourt.description || '',
          image_url: foundCourt.image_url || '',
          is_active: foundCourt.is_active !== undefined ? foundCourt.is_active : true
        });
      }
      setIsLoading(false);
    }
  }, [courtsData, courtId]);

  if (loadingAdminStatus || isLoading || courtsLoading || locationsLoading) {
    return (
      <div className={styles.editCourtScreen}>
        <Header title="Редактировать корт" showBackButton={true} />
        
        <div className={styles.content}>
          <div className={styles.loading}>Загрузка...</div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className={styles.editCourtScreen}>
        <Header title="Редактировать корт" showBackButton={true} />
        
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

  const handleUpdateCourt = async () => {
    try {
      const courtData = {
        ...court,
        location_id: parseInt(court.location_id),
        court_type: court.court_type
      };
      
      const initData = window.Telegram?.WebApp?.initData || sessionStorage.getItem('telegramInitData');
      await updateCourtMutation.mutateAsync({
        courtId: parseInt(courtId),
        updateData: courtData,
        initData
      });
      
      // После успешного обновления возвращаемся в админку
      navigate('/admin');
    } catch (error) {
      console.error('Error updating court:', error);
      showSnackBar('Ошибка при обновлении корта: ' + error.message, 'error');
    }
  };

  const handleCancel = () => {
    navigate('/admin');
  };

  const locations = locationsData?.locations || [];

  return (
    <div className={styles.editCourtScreen}>
      <Header title="Редактировать корт" showBackButton={true} />
      
      <div className={styles.content}>
        <div className={styles.form}>
          <Input
            label="Название"
            value={court.name}
            onChange={(e) => setCourt({...court, name: e.target.value})}
            placeholder="Введите название корта"
          />
          
          <Input
            label="Место"
            type="select"
            value={court.location_id}
            onChange={(e) => setCourt({...court, location_id: e.target.value})}
          >
            <option value="">Выберите место</option>
            {locations.map(location => (
              <option key={location.id} value={location.id}>{location.name}</option>
            ))}
          </Input>
          
          <Input
            label="Тип покрытия"
            type="select"
            value={court.court_type}
            onChange={(e) => setCourt({...court, court_type: e.target.value})}
          >
            <option value="hard">Хард</option>
            <option value="clay">Грунт</option>
            <option value="grass">Трава</option>
            <option value="carpet">Ковер</option>
          </Input>
          
          <Input
            label="Описание"
            value={court.description}
            onChange={(e) => setCourt({...court, description: e.target.value})}
            placeholder="Введите описание корта"
            multiline
            rows={3}
          />
          
          <Input
            label="URL изображения"
            value={court.image_url}
            onChange={(e) => setCourt({...court, image_url: e.target.value})}
            placeholder="Введите URL изображения корта"
          />
          
          <Input
            label="Активный"
            type="checkbox"
            checked={court.is_active}
            onChange={(e) => setCourt({...court, is_active: e.target.checked})}
          />
          
          <div className={styles.statusInfo}>
            <p>Статус: <span className={court.is_active ? styles.active : styles.inactive}>
              {court.is_active ? 'Активный' : 'Неактивный'}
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
              onClick={handleUpdateCourt}
              disabled={updateCourtMutation.isLoading}
            >
              {updateCourtMutation.isLoading ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditCourtScreen;