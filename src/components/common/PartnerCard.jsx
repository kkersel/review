import React from 'react';
import Button from '../Button.jsx';
import styles from './PartnerCard.module.scss';

const PartnerCard = ({ user, onSendMessage, loading = false }) => {
  if (loading) {
    return (
      <div className={styles.partnerCard}>
        <div className={styles.avatarSkeleton}></div>
        <div className={styles.userInfo}>
          <div className={styles.nameSkeleton}></div>
          <div className={styles.usernameSkeleton}></div>
          <div className={styles.ntrpSkeleton}></div>
        </div>
        <div className={styles.actionSkeleton}></div>
      </div>
    );
  }

  const handleSendMessage = () => {
    if (user.username) {
      const telegramUrl = `https://t.me/${user.username}`;
      window.open(telegramUrl, '_blank');
    }
  };

  return (
    <div className={styles.partnerCard}>
      <div className={styles.avatarContainer}>
        {user.avatar_url ? (
          <img 
            src={user.avatar_url} 
            alt={user.first_name}
            className={styles.avatar}
          />
        ) : (
          <div className={styles.avatarPlaceholder}>
            {user.first_name?.charAt(0) || '?'}
          </div>
        )}
      </div>
      
      <div className={styles.userInfo}>
        <div className={styles.name}>
          {user.first_name} {user.last_name}
        </div>
        {user.username && (
          <div className={styles.username}>@{user.username}</div>
        )}
        {user.ntrp_level && (
          <div className={styles.ntrpLevel}>Уровень NTRP: {user.ntrp_level}</div>
        )}
        {user.description && (
          <div className={styles.description}>{user.description}</div>
        )}
      </div>
      
      <Button 
        variant="primary" 
        size="sm"
        onClick={handleSendMessage}
        className={styles.messageButton}
      >
        Написать
      </Button>
    </div>
  );
};

export default PartnerCard;