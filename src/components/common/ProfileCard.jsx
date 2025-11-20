import React from 'react';
import styles from './ProfileCard.module.scss';

const ProfileCard = ({ user, loading = false }) => {
  if (loading) {
    return (
      <div className={styles.profileCard}>
        <div className={styles.avatarSkeleton}></div>
        <div className={styles.userInfo}>
          <div className={styles.nameSkeleton}></div>
          <div className={styles.usernameSkeleton}></div>
          <div className={styles.descriptionSkeleton}></div>
          <div className={styles.ntrpSkeleton}></div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.profileCard}>
      <div className={styles.avatarContainer}>
        {user.avatar_url || user.photo_url ? (
          <img
            src={user.avatar_url || user.photo_url}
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
        <h2 className={styles.name}>
          {user.first_name} {user.last_name}
        </h2>
        
        {user.username && (
          <div className={styles.username}>
            @{user.username}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfileCard;