const FRAME_SIZE = 1024;
const HOP_SIZE = 512;
const MFCC_COEFFICIENTS = 13;
const MEL_BANDS = 26;
const EPSILON = 1e-10;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value, digits = 4) {
  return Number(value.toFixed(digits));
}

function average(values) {
  if (!values.length) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function standardDeviation(values) {
  if (!values.length) {
    return 0;
  }

  const mean = average(values);
  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;

  return Math.sqrt(variance);
}

function vectorAverage(vectors, vectorLength) {
  if (!vectors.length) {
    return Array.from({ length: vectorLength }, () => 0);
  }

  const totals = Array.from({ length: vectorLength }, () => 0);

  vectors.forEach((vector) => {
    for (let index = 0; index < vectorLength; index += 1) {
      totals[index] += vector[index] ?? 0;
    }
  });

  return totals.map((value) => value / vectors.length);
}

function vectorVariance(vectors, means) {
  if (!vectors.length) {
    return 0;
  }

  const varianceTotals = vectors.map((vector) =>
    vector.reduce((sum, value, index) => sum + (value - means[index]) ** 2, 0),
  );

  return average(varianceTotals);
}

function normalize(samples) {
  let peak = 0;

  for (let index = 0; index < samples.length; index += 1) {
    peak = Math.max(peak, Math.abs(samples[index]));
  }

  if (!peak) {
    return Float32Array.from(samples);
  }

  return Float32Array.from(samples, (sample) => sample / peak);
}

function applyNoiseGate(samples, threshold = 0.015) {
  return Float32Array.from(samples, (sample) =>
    Math.abs(sample) < threshold ? 0 : sample,
  );
}

function splitFrames(signal, frameSize, hopSize) {
  const frames = [];

  for (let start = 0; start + frameSize <= signal.length; start += hopSize) {
    frames.push(signal.slice(start, start + frameSize));
  }

  return frames;
}

function createHammingWindow(size) {
  return Float32Array.from({ length: size }, (_, index) => {
    return 0.54 - 0.46 * Math.cos((2 * Math.PI * index) / (size - 1));
  });
}

function applyWindow(frame, window) {
  return Float32Array.from(frame, (sample, index) => sample * window[index]);
}

function reverseBits(value, bits) {
  let reversed = 0;

  for (let index = 0; index < bits; index += 1) {
    reversed = (reversed << 1) | (value & 1);
    value >>= 1;
  }

  return reversed;
}

function fft(real, imag) {
  const size = real.length;
  const bits = Math.log2(size);

  for (let index = 0; index < size; index += 1) {
    const swappedIndex = reverseBits(index, bits);

    if (swappedIndex > index) {
      [real[index], real[swappedIndex]] = [real[swappedIndex], real[index]];
      [imag[index], imag[swappedIndex]] = [imag[swappedIndex], imag[index]];
    }
  }

  for (let blockSize = 2; blockSize <= size; blockSize *= 2) {
    const halfBlock = blockSize / 2;
    const phaseStep = (-2 * Math.PI) / blockSize;

    for (let blockStart = 0; blockStart < size; blockStart += blockSize) {
      for (let pair = 0; pair < halfBlock; pair += 1) {
        const evenIndex = blockStart + pair;
        const oddIndex = evenIndex + halfBlock;
        const angle = phaseStep * pair;
        const twiddleReal = Math.cos(angle);
        const twiddleImag = Math.sin(angle);
        const tempReal =
          twiddleReal * real[oddIndex] - twiddleImag * imag[oddIndex];
        const tempImag =
          twiddleReal * imag[oddIndex] + twiddleImag * real[oddIndex];

        real[oddIndex] = real[evenIndex] - tempReal;
        imag[oddIndex] = imag[evenIndex] - tempImag;
        real[evenIndex] += tempReal;
        imag[evenIndex] += tempImag;
      }
    }
  }
}

function powerSpectrum(frame) {
  const real = Float32Array.from(frame);
  const imag = new Float32Array(frame.length);

  fft(real, imag);

  const spectrum = [];
  const binCount = Math.floor(frame.length / 2) + 1;

  for (let index = 0; index < binCount; index += 1) {
    spectrum.push(real[index] ** 2 + imag[index] ** 2);
  }

  return spectrum;
}

function zeroCrossingRate(frame) {
  let crossings = 0;

  for (let index = 1; index < frame.length; index += 1) {
    const previous = frame[index - 1];
    const current = frame[index];

    if ((previous >= 0 && current < 0) || (previous < 0 && current >= 0)) {
      crossings += 1;
    }
  }

  return crossings / frame.length;
}

function rms(frame) {
  let sum = 0;

  for (let index = 0; index < frame.length; index += 1) {
    sum += frame[index] * frame[index];
  }

  return Math.sqrt(sum / frame.length);
}

function hzToMel(hz) {
  return 2595 * Math.log10(1 + hz / 700);
}

function melToHz(mel) {
  return 700 * (10 ** (mel / 2595) - 1);
}

function createMelFilterBank(sampleRate, fftSize, filterCount) {
  const lowMel = hzToMel(0);
  const highMel = hzToMel(sampleRate / 2);
  const melPoints = Array.from({ length: filterCount + 2 }, (_, index) => {
    return lowMel + ((highMel - lowMel) * index) / (filterCount + 1);
  });
  const hzPoints = melPoints.map(melToHz);
  const bins = hzPoints.map((hz) => Math.floor(((fftSize + 1) * hz) / sampleRate));
  const binCount = Math.floor(fftSize / 2) + 1;

  return Array.from({ length: filterCount }, (_, filterIndex) => {
    const filter = new Float32Array(binCount);
    const left = bins[filterIndex];
    const center = bins[filterIndex + 1];
    const right = bins[filterIndex + 2];

    for (let bin = left; bin < center; bin += 1) {
      filter[bin] = (bin - left) / Math.max(center - left, 1);
    }

    for (let bin = center; bin < right; bin += 1) {
      filter[bin] = (right - bin) / Math.max(right - center, 1);
    }

    return filter;
  });
}

function dct(values, coefficientCount) {
  const output = [];

  for (let coefficient = 0; coefficient < coefficientCount; coefficient += 1) {
    let sum = 0;

    for (let index = 0; index < values.length; index += 1) {
      sum +=
        values[index] *
        Math.cos((Math.PI * coefficient * (index + 0.5)) / values.length);
    }

    output.push(sum);
  }

  return output;
}

function mfcc(frame, filterBank, window) {
  const windowed = applyWindow(frame, window);
  const spectrum = powerSpectrum(windowed);
  const melEnergies = filterBank.map((filter) => {
    let total = 0;

    for (let index = 0; index < filter.length; index += 1) {
      total += spectrum[index] * filter[index];
    }

    return Math.log(total + EPSILON);
  });

  return dct(melEnergies, MFCC_COEFFICIENTS);
}

function detectPitch(frame, sampleRate) {
  const energy = rms(frame);

  if (energy < 0.02) {
    return 0;
  }

  const minLag = Math.floor(sampleRate / 350);
  const maxLag = Math.floor(sampleRate / 60);
  let bestLag = -1;
  let bestCorrelation = 0;

  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let correlation = 0;

    for (let index = 0; index + lag < frame.length; index += 1) {
      correlation += frame[index] * frame[index + lag];
    }

    if (correlation > bestCorrelation) {
      bestCorrelation = correlation;
      bestLag = lag;
    }
  }

  if (bestLag <= 0 || bestCorrelation < 0.01) {
    return 0;
  }

  return sampleRate / bestLag;
}

function estimateSpeechRate(signal, sampleRate) {
  const frames = splitFrames(signal, FRAME_SIZE, HOP_SIZE);

  if (!frames.length) {
    return 0;
  }

  const energies = frames.map((frame) => rms(frame));
  const smoothed = energies.map((_, index) => {
    const window = energies.slice(Math.max(0, index - 2), index + 3);
    return average(window);
  });
  const baseline = average(smoothed);
  const threshold = baseline + standardDeviation(smoothed) * 0.35;
  let peaks = 0;
  let lastPeakTime = -Infinity;

  smoothed.forEach((value, index) => {
    const previous = smoothed[index - 1] ?? value;
    const next = smoothed[index + 1] ?? value;
    const time = (index * HOP_SIZE) / sampleRate;

    if (
      value > threshold &&
      value >= previous &&
      value > next &&
      time - lastPeakTime > 0.12
    ) {
      peaks += 1;
      lastPeakTime = time;
    }
  });

  return peaks / (signal.length / sampleRate || 1);
}

export async function extractVoiceFeatures(audioBlob) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const audioContext = new AudioContextClass();

  try {
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));
    const rawSamples = audioBuffer.getChannelData(0);
    const gatedSignal = applyNoiseGate(rawSamples);
    const normalizedSignal = normalize(gatedSignal);
    const frames = splitFrames(normalizedSignal, FRAME_SIZE, HOP_SIZE);
    const window = createHammingWindow(FRAME_SIZE);
    const filterBank = createMelFilterBank(
      audioBuffer.sampleRate,
      FRAME_SIZE,
      MEL_BANDS,
    );

    const mfccFrames = [];
    const energyFrames = [];
    const zcrFrames = [];
    const pitchFrames = [];

    frames.forEach((frame) => {
      mfccFrames.push(mfcc(frame, filterBank, window));
      energyFrames.push(rms(frame));
      zcrFrames.push(zeroCrossingRate(frame));

      const pitch = detectPitch(frame, audioBuffer.sampleRate);
      if (pitch > 0) {
        pitchFrames.push(pitch);
      }
    });

    const mfccMean = vectorAverage(mfccFrames, MFCC_COEFFICIENTS);
    const energyMean = average(energyFrames);
    const activeSpeechRatio =
      energyFrames.filter((value) => value >= energyMean * 0.7).length /
      Math.max(energyFrames.length, 1);

    return {
      durationSeconds: round(audioBuffer.duration, 2),
      preprocessing: {
        noiseGateThreshold: 0.015,
        normalization: "peak",
        mfccImplementation: "custom-web-audio",
      },
      features: {
        mfccMean: mfccMean.map((value) => round(value, 3)),
        mfccVariance: round(vectorVariance(mfccFrames, mfccMean), 3),
        pitchMeanHz: round(average(pitchFrames), 2),
        pitchVariationHz: round(standardDeviation(pitchFrames), 2),
        energyMean: round(energyMean, 4),
        energyVariation: round(standardDeviation(energyFrames), 4),
        zeroCrossingRate: round(average(zcrFrames), 4),
        activeSpeechRatio: round(clamp(activeSpeechRatio, 0, 1), 4),
        speechRateEstimate: round(
          estimateSpeechRate(normalizedSignal, audioBuffer.sampleRate),
          2,
        ),
      },
    };
  } finally {
    await audioContext.close();
  }
}
