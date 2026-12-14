import React from 'react';
import {Composition} from 'remotion';
import {AirbnbNoContract, AIRBNB_FRAMES} from './AirbnbNoContract';
import {Heater3am, HEATER_FRAMES} from './Heater3am';
import {PoliceNight, POLICE_FRAMES} from './PoliceNight';
import {SilentGuest, SILENT_FRAMES} from './SilentGuest';
import {BadCount, BAD_FRAMES} from './BadCount';
import {WrongDoor, WD_FRAMES} from './WrongDoor';
export const RemotionRoot: React.FC = () => (<><Composition id="AirbnbNoContract" component={AirbnbNoContract} durationInFrames={AIRBNB_FRAMES} fps={30} width={1080} height={1920} /><Composition id="Heater3am" component={Heater3am} durationInFrames={HEATER_FRAMES} fps={30} width={1080} height={1920} /><Composition id="PoliceNight" component={PoliceNight} durationInFrames={POLICE_FRAMES} fps={30} width={1080} height={1920} /><Composition id="SilentGuest" component={SilentGuest} durationInFrames={SILENT_FRAMES} fps={30} width={1080} height={1920} /><Composition id="BadCount" component={BadCount} durationInFrames={BAD_FRAMES} fps={30} width={1080} height={1920} /><Composition id="WrongDoor" component={WrongDoor} durationInFrames={WD_FRAMES} fps={30} width={1080} height={1920} /></>);
