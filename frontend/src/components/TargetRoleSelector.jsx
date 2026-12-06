import { useEffect, useState } from 'react';
import { CUSTOM_ROLE_OPTION, TARGET_ROLES } from '../constants/careerOptions';

export default function TargetRoleSelector({
  value = '',
  onChange,
  label = 'Target Role',
  required = false,
  className = '',
}) {
  const [isCustom, setIsCustom] = useState(() =>
    Boolean(value && !TARGET_ROLES.includes(value))
  );

  useEffect(() => {
    if (value && TARGET_ROLES.includes(value)) {
      setIsCustom(false);
    } else if (value && !TARGET_ROLES.includes(value)) {
      setIsCustom(true);
    }
  }, [value]);

  const selectValue = isCustom
    ? CUSTOM_ROLE_OPTION
    : TARGET_ROLES.includes(value)
    ? value
    : TARGET_ROLES[0];

  const handleSelectChange = (e) => {
    const selected = e.target.value;
    if (selected === CUSTOM_ROLE_OPTION) {
      setIsCustom(true);
      if (TARGET_ROLES.includes(value)) {
        onChange('');
      }
    } else {
      setIsCustom(false);
      onChange(selected);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {label && <label className="block text-xs font-medium mb-1">{label}</label>}
      <select
        value={selectValue}
        onChange={handleSelectChange}
        className="input-field"
        required={required && !isCustom}
      >
        {TARGET_ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
        <option value={CUSTOM_ROLE_OPTION}>{CUSTOM_ROLE_OPTION}</option>
      </select>

      {isCustom && (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Enter custom target role (e.g., Embedded Systems Engineer)"
          className="input-field"
          required={required}
        />
      )}
    </div>
  );
}

