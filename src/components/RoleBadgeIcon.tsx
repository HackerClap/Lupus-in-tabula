import React from 'react';
import {
  Bird,
  Eye,
  Flame,
  Handshake,
  Moon,
  Shield,
  Sparkles,
  Theater,
  User,
  Zap,
} from 'lucide-react';
import { ROLES } from '../data/roles';
import { RoleId } from '../types/game';

interface RoleBadgeIconProps {
  roleId: RoleId;
  size?: 'sm' | 'md' | 'lg';
}

export const RoleBadgeIcon: React.FC<RoleBadgeIconProps> = ({
  roleId,
  size = 'md',
}) => {
  const role = ROLES[roleId];
  const px = size === 'lg' ? 28 : size === 'sm' ? 16 : 20;
  const boxSize = size === 'lg' ? 56 : size === 'sm' ? 30 : 40;

  const renderIcon = () => {
    switch (roleId) {
      case 'lupo':
        return <Flame size={px} />;
      case 'veggente':
        return <Eye size={px} />;
      case 'medium':
        return <Sparkles size={px} />;
      case 'guardia':
        return <Shield size={px} />;
      case 'gufo':
        return <Bird size={px} />;
      case 'massone':
        return <Handshake size={px} />;
      case 'indemoniato':
        return <Zap size={px} />;
      case 'criceto':
        return <Moon size={px} />;
      case 'mitomane':
        return <Theater size={px} />;
      case 'villico':
      default:
        return <User size={px} />;
    }
  };

  return (
    <span
      className="role-crest"
      style={{
        width: boxSize,
        height: boxSize,
        color: role.color,
        borderColor: `${role.color}40`,
        backgroundColor: `${role.color}16`,
      }}
      aria-hidden="true"
    >
      {renderIcon()}
    </span>
  );
};
