import React from 'react';
import {Composition} from 'remotion';
import {AirbnbNoContract, AIRBNB_FRAMES} from './AirbnbNoContract';
export const RemotionRoot: React.FC = () => (<><Composition id="AirbnbNoContract" component={AirbnbNoContract} durationInFrames={AIRBNB_FRAMES} fps={30} width={1080} height={1920} /></>);
