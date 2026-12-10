import React, { useState } from 'react';
import Input from '../Inputs/Input';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';

const OtpVerification = ({ email, onVerified, onBack }) => {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState(null);
  const [infoMsg, setInfoMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    const trimmedOtp = otp.trim();
    if (!/^\d{6}$/.test(trimmedOtp)) {
      setError('Please enter a valid 6-digit verification code.');
      return;
    }

    setError('');
    setInfoMsg('');
    setIsLoading(true);

    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.VERIFY_EMAIL, {
        email,
        otp: trimmedOtp,
      });

      if (response.data?.token) {
        onVerified(response.data);
      }
    } catch (err) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Verification failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfoMsg('');
    setIsResending(true);

    try {
      const response = await axiosInstance.post(API_PATHS.AUTH.RESEND_OTP, { email });
      setInfoMsg(response.data?.message || 'A new code has been sent to your email.');
    } catch (err) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Could not resend verification code. Please try again.');
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className='w-[90vw] md:w-[33vw] p-7 flex flex-col justify-center'>
      <h3 className='text-lg font-semibold text-black'>Verify Your Email</h3>
      <p className='text-xs text-slate-700 mt-[5px] mb-6'>
        We sent a 6-digit verification code to <span className='font-semibold text-black'>{email}</span>.
      </p>

      <form onSubmit={handleVerify}>
        <Input
          value={otp}
          onChange={({ target }) => setOtp(target.value.replace(/\D/g, '').slice(0, 6))}
          label='6-Digit Verification Code'
          placeholder='123456'
          type='text'
        />

        {error && <p className='text-red-500 text-xs pb-2.5'>{error}</p>}
        {infoMsg && <p className='text-emerald-600 text-xs pb-2.5'>{infoMsg}</p>}

        <button type='submit' disabled={isLoading} className='btn-primary disabled:opacity-60'>
          {isLoading ? 'VERIFYING...' : 'VERIFY & CONTINUE'}
        </button>

        <div className='flex items-center justify-between text-[13px] text-slate-800 mt-3'>
          <button
            type='button'
            disabled={isResending}
            onClick={handleResend}
            className='font-medium text-black underline cursor-pointer disabled:opacity-50'
          >
            {isResending ? 'Sending...' : 'Resend Code'}
          </button>

          {onBack && (
            <button
              type='button'
              onClick={onBack}
              className='font-medium text-slate-600 underline cursor-pointer'
            >
              Back
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default OtpVerification;
