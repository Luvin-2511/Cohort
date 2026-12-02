/**
 * Shared axios instance for all JSON API calls in the frontend.
 * Import this instead of raw axios everywhere.
 */
import axios from 'axios'

const api = axios.create({
  baseURL: '/',
  withCredentials: true
})

const agentApi = axios.create({
  withCredentials: false
})

export { api, agentApi }
