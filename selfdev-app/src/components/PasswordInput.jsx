import React, { useState } from 'react'
import { Form, Icon } from 'semantic-ui-react'
import { useTranslation } from 'react-i18next'

import './PasswordInput.css'

// A Form.Input for passwords: hidden by default, with an eye button at the
// right edge of the field to show or hide the value.
export default function PasswordInput ({ icon = 'lock', showLabel, hideLabel, ...props }) {
  const { t } = useTranslation('PasswordInput')
  const [ visible, setVisible ] = useState(false)
  const label = visible ? (hideLabel || t('Hide password')) : (showLabel || t('Show password'))

  return (
    <Form.Input
      {...props}
      className='password-input'
      iconPosition='left'
      type={visible ? 'text' : 'password'}
      autoCapitalize='none'
      autoCorrect='off'
      spellCheck={false}
    >
      <input />
      <Icon name={icon} />
      <button
        type='button'
        className='password-input__toggle'
        aria-label={label}
        title={label}
        // Keep the focus and the caret in the field
        onMouseDown={e => e.preventDefault()}
        onClick={() => setVisible(!visible)}
      >
        <Icon name={visible ? 'eye slash' : 'eye'} fitted />
      </button>
    </Form.Input>
  )
}
