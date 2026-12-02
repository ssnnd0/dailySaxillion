import test from 'node:test';
import assert from 'node:assert/strict';
import { soundFX } from './sound';

test('soundFX safely exposes all UI, answer, and dive milestone sound methods and toggles mute', () => {
  const initialMuted = soundFX.isMuted();
  try {
    soundFX.setMuted(true);
    assert.equal(soundFX.isMuted(), true);
    soundFX.setMuted(false);
    assert.equal(soundFX.isMuted(), false);

    // Every method must be safe in non-browser/muted environments without throwing
    soundFX.playClick();
    soundFX.playToggle(true);
    soundFX.playToggle(false);
    soundFX.playModalOpen();
    soundFX.playModalClose();
    soundFX.playCopy();
    soundFX.playPause();
    soundFX.playResume();
    soundFX.playNextPrompt();
    soundFX.playStart();
    soundFX.playTickUrgent();
    soundFX.playInvalid();
    soundFX.playSkip();
    soundFX.playTimeout();
    soundFX.playCorrect('rare');
    soundFX.playTierReveal('saxillio');
    soundFX.playMilestone(2000);
    soundFX.playBestDepth();
    soundFX.playComplete();
  } finally {
    soundFX.setMuted(initialMuted);
  }
});
