import React from 'react';
import { Box, Text } from 'ink';
import { RetroBox } from '../shared/RetroBox.js';
import { COLORS } from '../../config/defaults.js';
import type { ModelOption } from '../../config/model-catalog.js';

interface ModelPickerProps {
  options: ModelOption[];
  selectedIndex: number;
  currentProvider: string;
  currentModel: string;
}

const MAX_VISIBLE = 7;

function labelFor(option: ModelOption): string {
  const recommended = option.recommended ? ' (recommended)' : '';
  return `[${option.provider}] ${option.label ?? option.model}${recommended}`;
}

export function ModelPicker({ options, selectedIndex, currentProvider, currentModel }: ModelPickerProps) {
  const start = Math.max(0, Math.min(
    selectedIndex - Math.floor(MAX_VISIBLE / 2),
    Math.max(options.length - MAX_VISIBLE, 0)
  ));
  const visible = options.slice(start, start + MAX_VISIBLE);

  return (
    <RetroBox title="MODEL PICKER" titleColor={COLORS.header1}>
      <Text color={COLORS.textDim}>enter: select  esc: cancel  up/down/j/k: navigate</Text>
      <Text color={COLORS.textDim} wrap="truncate-end">
        Current: [{currentProvider}] {currentModel}
      </Text>
      <Box marginTop={1} flexDirection="column">
        {visible.map((opt, i) => {
          const absoluteIndex = start + i;
          const selected = absoluteIndex === selectedIndex;
          const color = selected ? COLORS.textPrimary : COLORS.textDim;
          return (
            <Text
              key={`${opt.provider}:${opt.model}`}
              color={color}
              inverse={selected}
              bold={selected}
              wrap="truncate-end"
            >
              {selected ? '>' : ' '} {labelFor(opt)}
            </Text>
          );
        })}
      </Box>
    </RetroBox>
  );
}
