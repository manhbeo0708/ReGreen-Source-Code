// src/components/AppLogo.js
import React from 'react';
import { Image } from 'react-native';

export default function AppLogo({ size = 28, style, tintColor }) {
  return (
    <Image
      source={require('../../assets/gr-logo.png')} // đặt ảnh ở assets/gr-logo.png
      style={[{ width: size, height: size, resizeMode: 'contain', tintColor }, style]}
    />
  );
}
